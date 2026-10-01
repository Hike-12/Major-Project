-- Member Availability: online/offline presence tracking.
--
-- Design decisions:
--   * A single row per user_id (primary key = user_id).
--   * Upsert pattern: the user creates the row on first toggle.
--   * is_online defaults to false (Offline) until the member explicitly goes Online.
--   * updated_at is refreshed on every change via trigger.
--   * RLS isolates updates: only the row's owner may mutate it.
--   * NGO members of the same organisation may read each other's presence.
--   * Platform admins have unrestricted read access.

create table if not exists public.member_availability (
  user_id    uuid        primary key references public.profiles (id) on delete cascade,
  is_online  boolean     not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.member_availability is
  'Tracks the voluntary online/offline availability status for each platform member.';

-- Reuse the existing set_updated_at() trigger function defined in 20260820000002_profiles.sql.
create trigger member_availability_set_updated_at
  before update on public.member_availability
  for each row execute function public.set_updated_at();

-- RLS
alter table public.member_availability enable row level security;

-- Owner can insert (first time toggle) and update their own row.
create policy "member_availability_insert_own" on public.member_availability
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "member_availability_update_own" on public.member_availability
  for update to authenticated
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Member can read their own row.
create policy "member_availability_select_own" on public.member_availability
  for select to authenticated
  using (user_id = auth.uid());

-- NGO members can read availability of colleagues in the same NGO.
create policy "member_availability_select_same_ngo" on public.member_availability
  for select to authenticated
  using (
    exists (
      select 1 from public.ngo_members m
      where m.user_id = auth.uid()
        and exists (
          select 1 from public.ngo_members m2
          where m2.ngo_id = m.ngo_id
            and m2.user_id = member_availability.user_id
        )
    )
  );

-- Platform admins have full read access.
create policy "member_availability_select_admin" on public.member_availability
  for select to authenticated
  using (public.is_platform_admin());

-- Helper function: resolve the current availability status for a given user.
-- Returns FALSE when no row exists (user has never toggled = treated as Offline).
create or replace function public.get_member_is_online(p_user_id uuid)
returns boolean
language sql security definer set search_path = ''
stable
as $$
  select coalesce(
    (select is_online from public.member_availability where user_id = p_user_id),
    false
  );
$$;

-- Upsert helper RPC callable from the authenticated user only.
-- Ensures the user can only change their own availability.
create or replace function public.set_member_availability(p_is_online boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  insert into public.member_availability (user_id, is_online)
  values (auth.uid(), p_is_online)
  on conflict (user_id) do update
    set is_online = excluded.is_online;
end;
$$;

revoke all on function public.set_member_availability(boolean) from public;
grant execute on function public.set_member_availability(boolean) to authenticated;

revoke all on function public.get_member_is_online(uuid) from public;
grant execute on function public.get_member_is_online(uuid) to authenticated;
