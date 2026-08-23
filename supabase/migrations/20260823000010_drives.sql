-- Public NGO drives and per-drive volunteer participation.
do $$ begin
  create type public.drive_category as enum (
    'BEACH_CLEANUP', 'TREE_PLANTATION', 'FOOD_DISTRIBUTION',
    'BLOOD_DONATION', 'COMMUNITY_CLEANUP', 'EDUCATION', 'MEDICAL',
    'DISASTER_RELIEF', 'DONATION_DISTRIBUTION', 'OTHER'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.drive_status as enum (
    'DRAFT', 'PUBLISHED', 'REGISTRATION_CLOSED', 'ONGOING', 'COMPLETED', 'CANCELLED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.drive_registration_status as enum ('REGISTERED', 'CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.drive_attendance_status as enum ('PENDING', 'PRESENT', 'ABSENT');
exception when duplicate_object then null; end $$;

create table if not exists public.drives (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  category public.drive_category not null,
  description text not null,
  cover_image text,
  location_name text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  event_date date not null,
  start_time time not null,
  end_time time not null,
  registration_deadline timestamptz not null,
  max_volunteers integer not null,
  min_volunteers integer not null default 1,
  required_skills text[] not null default '{}',
  age_requirement text,
  volunteer_requirements text,
  equipment_provided text,
  special_instructions text,
  status public.drive_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint drives_title_length check (char_length(title) between 2 and 160),
  constraint drives_description_length check (char_length(description) between 2 and 10000),
  constraint drives_coordinates check (latitude between -90 and 90 and longitude between -180 and 180),
  constraint drives_time_order check (end_time > start_time),
  constraint drives_capacity_order check (min_volunteers > 0 and max_volunteers >= min_volunteers)
);

create table if not exists public.drive_registrations (
  id uuid primary key default gen_random_uuid(),
  drive_id uuid not null references public.drives(id) on delete cascade,
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  registration_status public.drive_registration_status not null default 'REGISTERED',
  attendance_status public.drive_attendance_status not null default 'PENDING',
  volunteer_hours numeric(6,2) not null default 0,
  registered_at timestamptz not null default now(),
  cancelled_at timestamptz,
  unique (drive_id, volunteer_id),
  constraint drive_registration_hours check (volunteer_hours >= 0)
);

create index if not exists drives_public_listing_idx on public.drives (status, event_date, start_time);
create index if not exists drives_ngo_status_idx on public.drives (ngo_id, status, event_date desc);
create index if not exists drive_registrations_drive_idx on public.drive_registrations (drive_id, registration_status);
create index if not exists drive_registrations_volunteer_idx on public.drive_registrations (volunteer_id, registration_status);

create trigger drives_set_updated_at before update on public.drives
for each row execute function public.set_updated_at();

alter table public.drives enable row level security;
alter table public.drive_registrations enable row level security;

drop policy if exists "published drives are visible to authenticated users" on public.drives;
create policy "published drives are visible to authenticated users" on public.drives
for select to authenticated using (status <> 'DRAFT');

drop policy if exists "ngo admins manage their drives" on public.drives;
create policy "ngo admins manage their drives" on public.drives
for all to authenticated using (public.is_ngo_admin(ngo_id)) with check (public.is_ngo_admin(ngo_id));

drop policy if exists "volunteers view their registrations" on public.drive_registrations;
create policy "volunteers view their registrations" on public.drive_registrations
for select to authenticated using (volunteer_id = auth.uid());

drop policy if exists "ngo admins view drive registrations" on public.drive_registrations;
create policy "ngo admins view drive registrations" on public.drive_registrations
for select to authenticated using (
  exists (select 1 from public.drives d where d.id = drive_id and public.is_ngo_admin(d.ngo_id))
);

create or replace function public.register_for_drive(p_drive_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_drive public.drives;
  v_registration public.drive_registrations;
  v_count integer;
  v_existing boolean := false;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  select * into v_drive from public.drives where id = p_drive_id for update;
  if not found or v_drive.status <> 'PUBLISHED' then raise exception 'This drive is not open for registration'; end if;
  if v_drive.registration_deadline < now() then raise exception 'Registration deadline has passed'; end if;
  select * into v_registration from public.drive_registrations where drive_id = p_drive_id and volunteer_id = auth.uid();
  v_existing := found;
  if v_existing and v_registration.registration_status = 'REGISTERED' then raise exception 'You are already registered for this drive'; end if;
  select count(*)::integer into v_count from public.drive_registrations where drive_id = p_drive_id and registration_status = 'REGISTERED';
  if v_count >= v_drive.max_volunteers then raise exception 'Registration is full'; end if;
  if v_existing then
    update public.drive_registrations set registration_status = 'REGISTERED', attendance_status = 'PENDING', volunteer_hours = 0, cancelled_at = null, registered_at = now()
    where id = v_registration.id returning * into v_registration;
  else
    insert into public.drive_registrations (drive_id, volunteer_id) values (p_drive_id, auth.uid()) returning * into v_registration;
  end if;
  return jsonb_build_object('id', v_registration.id, 'drive_id', p_drive_id, 'volunteer_id', auth.uid(), 'status', v_registration.registration_status);
end;
$$;

create or replace function public.cancel_drive_registration(p_drive_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_registration public.drive_registrations;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  update public.drive_registrations set registration_status = 'CANCELLED', cancelled_at = now()
  where drive_id = p_drive_id and volunteer_id = auth.uid() and registration_status = 'REGISTERED'
  returning * into v_registration;
  if not found then raise exception 'Active drive registration not found'; end if;
  return jsonb_build_object('id', v_registration.id, 'drive_id', p_drive_id, 'status', v_registration.registration_status);
end;
$$;

revoke all on function public.register_for_drive(uuid) from public;
grant execute on function public.register_for_drive(uuid) to authenticated;
revoke all on function public.cancel_drive_registration(uuid) from public;
grant execute on function public.cancel_drive_registration(uuid) to authenticated;