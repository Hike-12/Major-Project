-- Group volunteer onboarding is an application first; approval creates the group.
create table public.volunteer_group_applications (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  status text not null default 'PENDING'
    check (status in ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED')),
  group_name text not null check (char_length(trim(group_name)) between 2 and 120),
  group_type text not null,
  group_size integer not null check (group_size between 2 and 100),
  city text not null,
  description text not null check (char_length(trim(description)) between 20 and 500),
  group_logo_path text,
  coordinator_full_name text not null check (char_length(trim(coordinator_full_name)) between 2 and 100),
  coordinator_email text not null,
  coordinator_phone text not null,
  coordinator_role text not null,
  coordinator_communication_preference text not null,
  purpose text not null,
  main_activities text not null,
  duration_existing text not null,
  previous_volunteering boolean not null default false,
  previous_organization text,
  previous_activity_type text,
  previous_duration text,
  previous_description text,
  skills text[] not null,
  interests text[] not null,
  motivation text not null check (char_length(trim(motivation)) between 20 and 500),
  members jsonb not null default '[]'::jsonb,
  preferred_days text[] not null,
  preferred_times text[] not null,
  volunteering_mode text not null,
  commitment text not null,
  confirms_authority boolean not null default false check (confirms_authority),
  confirms_accuracy boolean not null default false check (confirms_accuracy),
  agrees_to_guidelines boolean not null default false check (agrees_to_guidelines),
  review_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index volunteer_group_applications_ngo_status_idx
  on public.volunteer_group_applications (ngo_id, status, created_at desc);
create index volunteer_group_applications_submitter_idx
  on public.volunteer_group_applications (submitted_by, created_at desc);
create unique index volunteer_group_applications_one_open_idx
  on public.volunteer_group_applications (submitted_by, ngo_id)
  where status in ('DRAFT', 'PENDING', 'CHANGES_REQUESTED');

create trigger volunteer_group_applications_set_updated_at
  before update on public.volunteer_group_applications
  for each row execute function public.set_updated_at();

alter table public.volunteer_group_applications enable row level security;

create policy "group_applications_select_own" on public.volunteer_group_applications
  for select to authenticated using (submitted_by = auth.uid());

create policy "group_applications_select_ngo_admin" on public.volunteer_group_applications
  for select to authenticated using (public.is_ngo_admin(ngo_id));

create policy "group_applications_insert_own" on public.volunteer_group_applications
  for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and status = 'PENDING'
    and exists (
      select 1 from public.ngos
      where public.ngos.id = ngo_id
        and public.ngos.verification_status = 'VERIFIED'
    )
  );

revoke update, delete on public.volunteer_group_applications from public, anon, authenticated;

create table public.volunteer_groups (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  application_id uuid not null unique references public.volunteer_group_applications(id) on delete restrict,
  group_name text not null,
  coordinator_user_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.volunteer_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.volunteer_groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  email_or_phone text not null,
  age_group text not null,
  role text not null check (role in ('COORDINATOR', 'MEMBER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  joined_at timestamptz not null default now()
);

create index volunteer_groups_ngo_idx on public.volunteer_groups (ngo_id, status, joined_at desc);
create index volunteer_group_members_group_idx on public.volunteer_group_members (group_id, status);

create trigger volunteer_groups_set_updated_at
  before update on public.volunteer_groups
  for each row execute function public.set_updated_at();

alter table public.volunteer_groups enable row level security;
alter table public.volunteer_group_members enable row level security;

create policy "volunteer_groups_select_own" on public.volunteer_groups
  for select to authenticated using (coordinator_user_id = auth.uid());
create policy "volunteer_groups_select_ngo" on public.volunteer_groups
  for select to authenticated using (public.is_ngo_member(ngo_id));
create policy "volunteer_group_members_select_own_group" on public.volunteer_group_members
  for select to authenticated using (
    exists (select 1 from public.volunteer_groups g where g.id = group_id and g.coordinator_user_id = auth.uid())
  );
create policy "volunteer_group_members_select_ngo" on public.volunteer_group_members
  for select to authenticated using (
    exists (select 1 from public.volunteer_groups g where g.id = group_id and public.is_ngo_member(g.ngo_id))
  );

revoke insert, update, delete on public.volunteer_groups from public, anon, authenticated;
revoke insert, update, delete on public.volunteer_group_members from public, anon, authenticated;

create or replace function public.review_group_volunteer_application(
  p_application_id uuid,
  p_decision text,
  p_review_notes text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_application public.volunteer_group_applications;
  v_group public.volunteer_groups;
  v_member jsonb;
  v_member_role text;
  v_member_count integer;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_decision is null or p_decision not in ('APPROVED', 'REJECTED', 'CHANGES_REQUESTED') then
    raise exception 'Invalid application decision';
  end if;

  select * into v_application from public.volunteer_group_applications
  where id = p_application_id for update;
  if not found then raise exception 'Group volunteer application not found'; end if;
  if not public.is_ngo_admin(v_application.ngo_id) then
    raise exception 'Only an NGO admin can review this application' using errcode = '42501';
  end if;
  if v_application.status not in ('PENDING', 'CHANGES_REQUESTED') then
    raise exception 'This application has already been reviewed';
  end if;

  update public.volunteer_group_applications
  set status = p_decision, reviewed_by = auth.uid(), reviewed_at = now(),
      review_notes = nullif(trim(p_review_notes), ''), updated_at = now()
  where id = p_application_id;

  if p_decision = 'APPROVED' then
    select count(*) into v_member_count
    from jsonb_array_elements(v_application.members);
    if v_member_count <> v_application.group_size then
      raise exception 'Group member count does not match group size';
    end if;
    if (select count(*) from jsonb_array_elements(v_application.members) item
        where item->>'role' = 'COORDINATOR') <> 1 then
      raise exception 'A group must have exactly one coordinator';
    end if;

    insert into public.volunteer_groups (
      ngo_id, application_id, group_name, coordinator_user_id
    ) values (
      v_application.ngo_id, v_application.id, v_application.group_name, v_application.submitted_by
    ) returning * into v_group;

    for v_member in select * from jsonb_array_elements(v_application.members) loop
      v_member_role := case when v_member->>'role' = 'COORDINATOR' then 'COORDINATOR' else 'MEMBER' end;
      insert into public.volunteer_group_members (
        group_id, full_name, email_or_phone, age_group, role
      ) values (
        v_group.id, v_member->>'fullName', v_member->>'emailOrPhone', v_member->>'ageGroup', v_member_role
      );
    end loop;
  end if;

  return jsonb_build_object(
    'application_id', v_application.id,
    'ngo_id', v_application.ngo_id,
    'status', p_decision,
    'activated', p_decision = 'APPROVED',
    'group_id', case when v_group.id is null then null else v_group.id end
  );
end;
$$;

revoke all on function public.review_group_volunteer_application(uuid, text, text) from public;
grant execute on function public.review_group_volunteer_application(uuid, text, text) to authenticated;