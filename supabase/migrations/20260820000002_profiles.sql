-- User profiles for authenticated platform users.
--
-- * A profile row is auto-created when a Supabase Auth user signs up.
-- * `role` is the platform-level category (NGO or PLATFORM_ADMIN). It can never
--   be changed through a client-controlled update (see prevent_role_escalation).
-- * The NGO-level role (NGO_ADMIN / NGO_MEMBER) lives on ngo_members.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_platform_role not null default 'NGO',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Application profile for authenticated platform users. Role is the platform-level category; NGO-level role lives on ngo_members.';

-- Auto-create a profile when a user signs up through Supabase Auth.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), new.email, '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at current on row changes.
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- A normal user must never be able to promote themselves (or anyone) to
-- PLATFORM_ADMIN. Role changes are allowed only for service-role (controlled
-- administrative setup) or an existing platform admin.
create or replace function public.prevent_role_escalation() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if coalesce(auth.role(), '') = 'service_role'
       or exists (
         select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'PLATFORM_ADMIN'
       ) then
      return new;
    end if;
    raise exception 'Only a platform admin can change user roles';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Authorization helper: is the current authenticated user a platform admin?
-- SECURITY DEFINER so policies can use it without RLS recursion.
create or replace function public.is_platform_admin() returns boolean
language sql security definer set search_path = '' stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'PLATFORM_ADMIN'
  );
$$;

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy "profiles_select_admin" on public.profiles
  for select to authenticated
  using (public.is_platform_admin());

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());