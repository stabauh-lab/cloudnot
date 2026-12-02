create type public.app_role as enum ('admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'CloudNet user',
  avatar_url text,
  suspended_at timestamptz,
  max_sandboxes integer not null default 2,
  max_cpu integer not null default 4,
  max_memory_gb integer not null default 8,
  max_storage_gb integer not null default 20,
  max_creates_per_hour integer not null default 3,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 60),
  constraint profiles_positive_limits check (max_sandboxes > 0 and max_cpu > 0 and max_memory_gb > 0 and max_storage_gb > 0 and max_creates_per_hour > 0)
);
grant select on public.profiles to authenticated;
grant update(display_name, avatar_url) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users and admins can view profiles" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Users can edit their profile details" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique(user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users and admins can view roles" on public.user_roles for select to authenticated using ((select auth.uid()) = user_id or (select public.has_role((select auth.uid()), 'admin')));

create table public.sandboxes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider_id text unique,
  name text not null,
  image text not null,
  cpu integer not null,
  memory_gb integer not null,
  disk_gb integer not null,
  status text not null default 'creating',
  error_message text,
  last_started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sandboxes_name_length check (char_length(name) between 1 and 40),
  constraint sandboxes_status_valid check (status in ('creating', 'running', 'stopped', 'starting', 'stopping', 'restarting', 'deleting', 'error')),
  constraint sandboxes_resources_positive check (cpu > 0 and memory_gb > 0 and disk_gb > 0)
);
grant select, insert, update, delete on public.sandboxes to authenticated;
grant all on public.sandboxes to service_role;
alter table public.sandboxes enable row level security;
create index sandboxes_user_created_idx on public.sandboxes(user_id, created_at desc);
create policy "Owners and admins can view sandboxes" on public.sandboxes for select to authenticated using ((select auth.uid()) = user_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners can create sandboxes" on public.sandboxes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners can update sandboxes" on public.sandboxes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owners can delete sandboxes" on public.sandboxes for delete to authenticated using ((select auth.uid()) = user_id);

create table public.sandbox_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sandbox_id uuid references public.sandboxes(id) on delete cascade,
  action text not null,
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert on public.sandbox_events to authenticated;
grant all on public.sandbox_events to service_role;
alter table public.sandbox_events enable row level security;
create index sandbox_events_user_created_idx on public.sandbox_events(user_id, created_at desc);
create index sandbox_events_sandbox_created_idx on public.sandbox_events(sandbox_id, created_at desc);
create policy "Owners and admins can view activity" on public.sandbox_events for select to authenticated using ((select auth.uid()) = user_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners can record activity" on public.sandbox_events for insert to authenticated with check ((select auth.uid()) = user_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger sandboxes_set_updated_at before update on public.sandboxes for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(new.email, 'CloudNet user'), '@', 1)), 60), new.raw_user_meta_data ->> 'avatar_url');
  insert into public.user_roles (user_id, role)
  values (new.id, case when lower(coalesce(new.email, '')) = 'ranjghimire12@gmail.com' then 'admin'::public.app_role else 'user'::public.app_role end);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();