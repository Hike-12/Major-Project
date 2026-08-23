-- Solo volunteer applications are reviewable requests, not active memberships.
create table public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_user_id uuid not null references public.profiles(id) on delete cascade,
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  application_type text not null default 'SOLO' check (application_type = 'SOLO'),
  status text not null default 'PENDING'
    check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED')),
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  email text not null,
  phone text not null,
  city text not null,
  state_region text not null,
  country text not null,
  date_of_birth date,
  gender text,
  profile_photo_path text,
  education_level text not null,
  field_of_study text,
  institution_name text,
  currently_studying boolean not null default false,
  current_course text,
  occupation text not null,
  organization_name text,
  years_of_experience numeric(4, 1) check (years_of_experience is null or years_of_experience between 0 and 99),
  languages text[] not null default '{}',
  certifications jsonb not null default '[]'::jsonb,
  previous_volunteering boolean not null default false,
  previous_organization_name text,
  previous_role text,
  previous_duration text,
  previous_responsibilities text,
  skills text[] not null,
  interests text[] not null,
  motivation text not null check (char_length(trim(motivation)) between 20 and 500),
  frequency text not null,
  preferred_days text[] not null,
  preferred_times text[] not null,
  volunteering_mode text not null,
  commitment text not null,
  confirms_accuracy boolean not null default false check (confirms_accuracy),
  agrees_to_guidelines boolean not null default false check (agrees_to_guidelines),
  understands_review boolean not null default false check (understands_review),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index volunteer_applications_ngo_status_idx
  on public.volunteer_applications (ngo_id, status, created_at desc);
create index volunteer_applications_applicant_idx
  on public.volunteer_applications (applicant_user_id, created_at desc);
create unique index volunteer_applications_one_open_per_ngo_idx
  on public.volunteer_applications (applicant_user_id, ngo_id)
  where status in ('PENDING', 'CHANGES_REQUESTED');

create trigger volunteer_applications_set_updated_at
  before update on public.volunteer_applications
  for each row execute function public.set_updated_at();

alter table public.volunteer_applications enable row level security;

create policy "volunteer_applications_select_own" on public.volunteer_applications
  for select to authenticated
  using (applicant_user_id = auth.uid());

create policy "volunteer_applications_insert_own" on public.volunteer_applications
  for insert to authenticated
  with check (
    applicant_user_id = auth.uid()
    and status = 'PENDING'
    and application_type = 'SOLO'
  );

revoke update, delete on public.volunteer_applications from public, anon, authenticated;