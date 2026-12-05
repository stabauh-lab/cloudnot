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
    raise exception 'Referral invitations must be claimed within_depth of creating an account';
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
    set max_memory_gb = greatest(max_memory_gb, 32), referral_rewarded_at = now()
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