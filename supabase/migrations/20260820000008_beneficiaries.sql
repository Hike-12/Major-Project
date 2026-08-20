-- Beneficiary Domain Entity & Lifecycle Management.
--
-- * Beneficiaries are domain entities managed by verified NGOs (NOT auth users).
-- * Scoped strictly to the creating NGO (ngo_id).
-- * No unique constraint on full_name to allow distinct individuals with identical names.
-- * Status is either 'ACTIVE' or 'INACTIVE' (archival/deactivation instead of hard-deletion).

do $$ begin
  create type public.beneficiary_status as enum ('ACTIVE', 'INACTIVE');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.beneficiaries (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos (id) on delete cascade,
  full_name text not null,
  date_of_birth date,
  gender text,
  phone text,
  address text,
  city text,
  state text,
  country text,
  latitude double precision,
  longitude double precision,
  household_size integer not null default 1 check (household_size > 0),
  notes text,
  status public.beneficiary_status not null default 'ACTIVE',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint beneficiaries_latitude_range check (latitude is null or (latitude between -90 and 90)),
  constraint beneficiaries_longitude_range check (longitude is null or (longitude between -180 and 180))
);

comment on table public.beneficiaries is
  'Beneficiary records managed by NGOs for relief coordination and identity deduplication.';

-- Indexes for efficient NGO-scoped queries, search, and duplicate detection
create index if not exists idx_beneficiaries_ngo_status
  on public.beneficiaries (ngo_id, status);

create index if not exists idx_beneficiaries_ngo_name
  on public.beneficiaries (ngo_id, lower(full_name));

create index if not exists idx_beneficiaries_ngo_phone
  on public.beneficiaries (ngo_id, phone);

-- Update timestamp trigger
drop trigger if exists beneficiaries_set_updated_at on public.beneficiaries;
create trigger beneficiaries_set_updated_at
  before update on public.beneficiaries
  for each row execute function public.set_updated_at();

-- Row Level Security
alter table public.beneficiaries enable row level security;

drop policy if exists "beneficiaries_select_same_ngo" on public.beneficiaries;
create policy "beneficiaries_select_same_ngo" on public.beneficiaries
  for select to authenticated
  using (public.is_ngo_member(ngo_id) or public.is_platform_admin());

drop policy if exists "beneficiaries_insert_member" on public.beneficiaries;
create policy "beneficiaries_insert_member" on public.beneficiaries
  for insert to authenticated
  with check (public.is_ngo_member(ngo_id));

drop policy if exists "beneficiaries_update_member" on public.beneficiaries;
create policy "beneficiaries_update_member" on public.beneficiaries
  for update to authenticated
  using (public.is_ngo_member(ngo_id))
  with check (public.is_ngo_member(ngo_id));

drop policy if exists "beneficiaries_delete_admin" on public.beneficiaries;
create policy "beneficiaries_delete_admin" on public.beneficiaries
  for delete to authenticated
  using (public.is_ngo_admin(ngo_id));
