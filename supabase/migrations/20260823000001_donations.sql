-- Donation records created by authenticated platform users.
-- Nearby visibility is enforced by the donation service using the stored
-- coordinates and the verified NGO's registered coordinates.

do $$ begin
  create type public.donation_type as enum (
  'FOOD',
  'CLOTHES',
  'MEDICINES',
  'BOOKS',
  'ELECTRONICS',
  'HOUSEHOLD_ITEMS',
  'OTHER'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.donation_status as enum ('ACTIVE', 'EXPIRED', 'CANCELLED');
exception when duplicate_object then null;
end $$;

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete restrict,
  donation_type public.donation_type not null,
  title text not null,
  description text,
  quantity numeric not null,
  unit text not null,
  donor_type text not null default 'Individual',
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  available_from timestamptz not null default now(),
  available_until timestamptz not null,
  expiry_at timestamptz,
  images text[] not null default '{}',
  special_instructions text,
  details jsonb not null default '{}'::jsonb,
  status public.donation_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint donations_quantity_positive check (quantity > 0),
  constraint donations_latitude_range check (latitude between -90 and 90),
  constraint donations_longitude_range check (longitude between -180 and 180),
  constraint donations_availability_order check (available_until > available_from),
  constraint donations_expiry_order check (expiry_at is null or expiry_at >= available_from)
);

create index donations_created_by_created_at_idx on public.donations (created_by, created_at desc);
create index donations_active_until_idx on public.donations (status, available_until);

create trigger donations_set_updated_at
  before update on public.donations
  for each row execute function public.set_updated_at();

alter table public.donations enable row level security;

create policy "donations_insert_own" on public.donations
  for insert to authenticated
  with check (created_by = auth.uid());

create policy "donations_select_own" on public.donations
  for select to authenticated
  using (created_by = auth.uid());

create policy "donations_update_own" on public.donations
  for update to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create or replace function public.is_donation_nearby(
  p_latitude double precision,
  p_longitude double precision,
  p_radius_km double precision default 10
) returns boolean
language sql security definer set search_path = '' stable
as $$
  select exists (
    select 1
    from public.ngo_members m
    join public.ngos n on n.id = m.ngo_id
    where m.user_id = auth.uid()
      and n.verification_status = 'VERIFIED'
      and n.latitude is not null
      and n.longitude is not null
      and 6371 * 2 * asin(sqrt(
        power(sin(radians(p_latitude - n.latitude) / 2), 2) +
        cos(radians(n.latitude)) * cos(radians(p_latitude)) *
        power(sin(radians(p_longitude - n.longitude) / 2), 2)
      )) <= p_radius_km
  );
$$;

drop policy if exists "donations_select_verified_ngo" on public.donations;
create policy "donations_select_verified_ngo" on public.donations
  for select to authenticated
  using (
    public.is_donation_nearby(latitude, longitude)
  );

create policy "donations_select_platform_admin" on public.donations
  for select to authenticated
  using (public.is_platform_admin());

comment on table public.donations is
  'Donations are discoverable by verified NGOs within 10 km; workflow actions are intentionally out of scope for this phase.';