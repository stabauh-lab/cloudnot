ALTER TABLE public.profiles
  ADD COLUMN referral_code text DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  ADD COLUMN country_code text,
  ADD COLUMN referral_rewarded_at timestamptz;

UPDATE public.profiles
SET referral_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
WHERE referral_code IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN referral_code SET NOT NULL,
  ADD CONSTRAINT profiles_referral_code_format CHECK (referral_code ~ '^[A-Z0-9]{10}$'),
  ADD CONSTRAINT profiles_country_code_format CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$');

CREATE UNIQUE INDEX profiles_referral_code_idx ON public.profiles (referral_code);

CREATE TABLE public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referred_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.referrals TO authenticated;
GRANT ALL ON public.referrals TO service_role;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view their own referrals"
ON public.referrals FOR SELECT TO authenticated
USING ((select auth.uid()) = referrer_id OR (select auth.uid()) = referred_id);

CREATE INDEX referrals_referrer_created_idx ON public.referrals (referrer_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.protect_profile_system_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO public
AS $$
begin
  if (select auth.uid()) is not null and (
    new.id is distinct from old.id
    or new.created_at is distinct from old.created_at
    or new.suspended_at is distinct from old.suspended_at
    or new.max_sandboxes is distinct from old.max_sandboxes
    or new.max_cpu is distinct from old.max_cpu
    or new.max_memory_gb is distinct from old.max_memory_gb
    or new.max_storage_gb is distinct from old.max_storage_gb
    or new.max_creates_per_hour is distinct from old.max_creates_per_hour
    or new.referral_code is distinct from old.referral_code
    or new.country_code is distinct from old.country_code
    or new.referral_rewarded_at is distinct from old.referral_rewarded_at
  ) then
    raise exception 'Account limits and referral fields can only be changed by CloudNet';
  end if;
  return new;
end;
$$;

CREATE TRIGGER profiles_protect_system_fields
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_system_fields();

CREATE OR REPLACE FUNCTION public.claim_referral(
  _referred_id uuid,
  _code text,
  _country_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
declare
  referrer public.profiles%rowtype;
  referred public.profiles%rowtype;
  inserted_id uuid;
  existing_referrer_id uuid;
  total integer;
  required integer;
begin
  if _referred_id is null then
    raise exception 'A verified new account is required';
  end if;

  select * into referred from public.profiles where id = _referred_id for update;
  if not found then
    raise exception 'Profile not found';
  end if;
  if referred.created_at < now() - interval '1 day' then
    raise exception 'Referral invitations must be claimed within 24 hours of creating an account';
  end if;

  select * into referrer from public.profiles where referral_code = upper(trim(_code)) for update;
  if not found then
    raise exception 'This referral code is not valid';
  end if;
  if referrer.id = referred.id then
    raise exception 'You cannot refer your own account';
  end if;

  if _country_code is null or _country_code !~ '^[A-Z]{2}$' then
    _country_code := 'ZZ';
  end if;
  update public.profiles set country_code = _country_code where id = referred.id;

  insert into public.referrals (referrer_id, referred_id)
  values (referrer.id, referred.id)
  on conflict (referred_id) do nothing
  returning id into inserted_id;

  if inserted_id is null then
    select r.referrer_id into existing_referrer_id from public.referrals r where r.referred_id = referred.id;
    if existing_referrer_id is distinct from referrer.id then
      raise exception 'This account has already claimed a referral invitation';
    end if;
  end if;

  select count(*) into total from public.referrals where referrer_id = referrer.id;
  required := case when referrer.country_code in (
    'US','CA','GB','AU','NZ','DE','FR','NL','SE','NO','DK','FI','CH','AT','BE','IE','LU','JP','SG'
  ) then 10 else 20 end;

  if total >= required and referrer.referral_rewarded_at is null then
    update public.profiles
    set max_memory_gb = greatest(max_memory_gb, 16), referral_rewarded_at = now()
    where id = referrer.id and referral_rewarded_at is null;
  end if;

  return jsonb_build_object(
    'claimed', true,
    'referrer_id', referrer.id,
    'referral_count', total,
    'required_referrals', required,
    'qualified', total >= required
  );
end;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_referral(uuid, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_referral(uuid, text, text) TO service_role;