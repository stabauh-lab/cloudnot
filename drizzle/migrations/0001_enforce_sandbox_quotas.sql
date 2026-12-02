create or replace function public.enforce_sandbox_quota()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  account public.profiles%rowtype;
  current_count integer;
  current_cpu integer;
  current_memory integer;
  current_storage integer;
  recent_creates integer;
begin
  if (select auth.uid()) is null or new.user_id <> (select auth.uid()) then
    raise exception 'You can only create sandboxes for your own account';
  end if;

  select * into account from public.profiles where id = new.user_id for update;
  if not found then
    raise exception 'Profile not found';
  end if;
  if account.suspended_at is not null then
    raise exception 'Your account is suspended';
  end if;

  select count(*), coalesce(sum(cpu), 0), coalesce(sum(memory_gb), 0), coalesce(sum(disk_gb), 0)
  into current_count, current_cpu, current_memory, current_storage
  from public.sandboxes where user_id = new.user_id;

  select count(*) into recent_creates from public.sandbox_events
  where user_id = new.user_id and action = 'created' and created_at > now() - interval '1 hour';

  if current_count >= account.max_sandboxes then
    raise exception 'Sandbox limit reached (%). Delete a sandbox before creating another.', account.max_sandboxes;
  end if;
  if current_cpu + new.cpu > account.max_cpu then
    raise exception 'CPU quota exceeded. % of % vCPU would be allocated.', current_cpu + new.cpu, account.max_cpu;
  end if;
  if current_memory + new.memory_gb > account.max_memory_gb then
    raise exception 'Memory quota exceeded. % of % GiB would be allocated.', current_memory + new.memory_gb, account.max_memory_gb;
  end if;
  if current_storage + new.disk_gb > account.max_storage_gb then
    raise exception 'Storage quota exceeded. % of % GiB would be allocated.', current_storage + new.disk_gb, account.max_storage_gb;
  end if;
  if recent_creates >= account.max_creates_per_hour then
    raise exception 'Creation rate limit reached. Try again later.';
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_sandbox_quota() from public, anon;

create trigger sandboxes_enforce_quota before insert on public.sandboxes for each row execute function public.enforce_sandbox_quota();

create or replace function public.record_sandbox_creation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.sandbox_events (user_id, sandbox_id, action, message, metadata)
  values (new.user_id, new.id, 'created', 'Sandbox ' || new.name || ' was created', jsonb_build_object('image', new.image, 'cpu', new.cpu, 'memory_gb', new.memory_gb, 'disk_gb', new.disk_gb));
  return new;
end;
$$;
revoke execute on function public.record_sandbox_creation() from public, anon;
create trigger sandboxes_record_creation after insert on public.sandboxes for each row execute function public.record_sandbox_creation();