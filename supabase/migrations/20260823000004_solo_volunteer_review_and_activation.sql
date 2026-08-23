-- Approved solo applications create the volunteer record and NGO relationship.
-- Submission itself remains a separate PENDING application state.
create table public.volunteer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  city text not null,
  state_region text not null,
  country text not null,
  profile_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.volunteer_ngo_relationships (
  id uuid primary key default gen_random_uuid(),
  volunteer_profile_id uuid not null references public.volunteer_profiles(id) on delete cascade,
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  application_id uuid not null unique references public.volunteer_applications(id) on delete restrict,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (volunteer_profile_id, ngo_id)
);

create index volunteer_relationships_ngo_idx
  on public.volunteer_ngo_relationships (ngo_id, status, joined_at desc);

create trigger volunteer_profiles_set_updated_at
  before update on public.volunteer_profiles
  for each row execute function public.set_updated_at();

alter table public.volunteer_profiles enable row level security;
alter table public.volunteer_ngo_relationships enable row level security;

create policy "volunteer_profiles_select_own" on public.volunteer_profiles
  for select to authenticated using (user_id = auth.uid());

create policy "volunteer_profiles_select_ngo" on public.volunteer_profiles
  for select to authenticated using (
    exists (
      select 1 from public.volunteer_ngo_relationships r
      where r.volunteer_profile_id = id
        and public.is_ngo_member(r.ngo_id)
        and r.status = 'ACTIVE'
    )
  );

create policy "volunteer_relationships_select_own" on public.volunteer_ngo_relationships
  for select to authenticated using (
    exists (
      select 1 from public.volunteer_profiles p
      where p.id = volunteer_profile_id and p.user_id = auth.uid()
    )
  );

create policy "volunteer_relationships_select_ngo" on public.volunteer_ngo_relationships
  for select to authenticated using (public.is_ngo_member(ngo_id));

create policy "volunteer_applications_select_ngo_admin" on public.volunteer_applications
  for select to authenticated using (public.is_ngo_admin(ngo_id));

revoke insert, update, delete on public.volunteer_profiles from public, anon, authenticated;
revoke insert, update, delete on public.volunteer_ngo_relationships from public, anon, authenticated;

create or replace function public.review_solo_volunteer_application(
  p_application_id uuid,
  p_decision text,
  p_review_notes text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_application public.volunteer_applications;
  v_profile public.volunteer_profiles;
  v_relationship public.volunteer_ngo_relationships;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if p_decision is null or p_decision not in ('APPROVED', 'REJECTED', 'CHANGES_REQUESTED') then
    raise exception 'Invalid application decision';
  end if;

  select * into v_application
  from public.volunteer_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Volunteer application not found';
  end if;

  if not public.is_ngo_admin(v_application.ngo_id) then
    raise exception 'Only an NGO admin can review this application' using errcode = '42501';
  end if;

  if v_application.status not in ('PENDING', 'CHANGES_REQUESTED') then
    raise exception 'This application has already been reviewed';
  end if;

  update public.volunteer_applications
  set status = p_decision,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      review_notes = nullif(trim(p_review_notes), ''),
      updated_at = now()
  where id = p_application_id
  returning * into v_application;

  if p_decision = 'APPROVED' then
    insert into public.volunteer_profiles (
      user_id, full_name, email, phone, city, state_region, country, profile_data
    ) values (
      v_application.applicant_user_id,
      v_application.full_name,
      v_application.email,
      v_application.phone,
      v_application.city,
      v_application.state_region,
      v_application.country,
      jsonb_build_object(
        'application_id', v_application.id,
        'date_of_birth', v_application.date_of_birth,
        'gender', v_application.gender,
        'education_level', v_application.education_level,
        'field_of_study', v_application.field_of_study,
        'institution_name', v_application.institution_name,
        'currently_studying', v_application.currently_studying,
        'current_course', v_application.current_course,
        'occupation', v_application.occupation,
        'organization_name', v_application.organization_name,
        'years_of_experience', v_application.years_of_experience,
        'languages', to_jsonb(v_application.languages),
        'certifications', v_application.certifications,
        'previous_volunteering', v_application.previous_volunteering,
        'skills', to_jsonb(v_application.skills),
        'interests', to_jsonb(v_application.interests),
        'motivation', v_application.motivation,
        'frequency', v_application.frequency,
        'preferred_days', to_jsonb(v_application.preferred_days),
        'preferred_times', to_jsonb(v_application.preferred_times),
        'volunteering_mode', v_application.volunteering_mode,
        'commitment', v_application.commitment
      )
    )
    on conflict (user_id) do update set
      full_name = excluded.full_name,
      email = excluded.email,
      phone = excluded.phone,
      city = excluded.city,
      state_region = excluded.state_region,
      country = excluded.country,
      profile_data = excluded.profile_data,
      updated_at = now()
    returning * into v_profile;

    insert into public.volunteer_ngo_relationships (
      volunteer_profile_id, ngo_id, application_id
    ) values (v_profile.id, v_application.ngo_id, v_application.id)
    on conflict (volunteer_profile_id, ngo_id) do update set
      application_id = excluded.application_id,
      status = 'ACTIVE',
      joined_at = now()
    returning * into v_relationship;
  end if;

  return jsonb_build_object(
    'application_id', v_application.id,
    'ngo_id', v_application.ngo_id,
    'applicant_user_id', v_application.applicant_user_id,
    'status', v_application.status,
    'reviewed_at', v_application.reviewed_at,
    'activated', p_decision = 'APPROVED',
    'volunteer_profile_id', case when v_profile.id is null then null else v_profile.id end,
    'relationship_id', case when v_relationship.id is null then null else v_relationship.id end
  );
end;
$$;

revoke all on function public.review_solo_volunteer_application(uuid, text, text) from public;
grant execute on function public.review_solo_volunteer_application(uuid, text, text) to authenticated;