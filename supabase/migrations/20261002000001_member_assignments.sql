-- ==============================================================================
-- ResourceBridge Migration: AI-Powered Member Recommendation & Assignment System
-- Migration ID: 20261002000001_member_assignments.sql
-- Module: features/assignments
-- ==============================================================================

-- 1. Create member_assignments table
create table if not exists public.member_assignments (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  assignment_type text not null check (assignment_type in ('DONATION_COLLECTION', 'DRIVE_TASK')),
  donation_id uuid references public.donations(id) on delete cascade,
  drive_id uuid references public.drives(id) on delete cascade,
  status text not null default 'ASSIGNED' check (status in ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  notes text,
  scheduled_date date,
  scheduled_start_time time,
  scheduled_end_time time,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint member_assignment_target_check check (
    (assignment_type = 'DONATION_COLLECTION' and donation_id is not null) or
    (assignment_type = 'DRIVE_TASK' and drive_id is not null)
  )
);

comment on table public.member_assignments is
  'Records manual assignments made by NGO Admins for donation collections and drive tasks.';

-- 2. Performance indexes
create index if not exists idx_member_assignments_assigned_to_status
  on public.member_assignments (assigned_to, status);

create index if not exists idx_member_assignments_ngo_status
  on public.member_assignments (ngo_id, status);

create index if not exists idx_member_assignments_donation
  on public.member_assignments (donation_id);

create index if not exists idx_member_assignments_drive
  on public.member_assignments (drive_id);

-- Enforce uniqueness: Only one active collection assignment per donation at a time
create unique index if not exists idx_unique_active_donation_assignment
  on public.member_assignments (donation_id)
  where status in ('ASSIGNED', 'IN_PROGRESS');

-- Enforce uniqueness: Prevent duplicate active drive assignment for the same volunteer
create unique index if not exists idx_unique_active_drive_volunteer_assignment
  on public.member_assignments (drive_id, assigned_to)
  where status in ('ASSIGNED', 'IN_PROGRESS');

-- 3. Triggers for updated_at
drop trigger if exists member_assignments_set_updated_at on public.member_assignments;
create trigger member_assignments_set_updated_at
  before update on public.member_assignments
  for each row execute function public.set_updated_at();

-- 4. Enable Row Level Security
alter table public.member_assignments enable row level security;

-- Policies
drop policy if exists "member_assignments_select_ngo" on public.member_assignments;
create policy "member_assignments_select_ngo" on public.member_assignments
  for select to authenticated
  using (
    public.is_ngo_member(ngo_id) or
    assigned_to = auth.uid() or
    public.is_platform_admin()
  );

drop policy if exists "member_assignments_update_assignee_or_admin" on public.member_assignments;
create policy "member_assignments_update_assignee_or_admin" on public.member_assignments
  for update to authenticated
  using (
    assigned_to = auth.uid() or
    public.is_ngo_admin(ngo_id) or
    public.is_platform_admin()
  )
  with check (
    assigned_to = auth.uid() or
    public.is_ngo_admin(ngo_id) or
    public.is_platform_admin()
  );

-- 5. Atomic RPC: assign_donation_collector
create or replace function public.assign_donation_collector(
  p_donation_id uuid,
  p_member_user_id uuid,
  p_notes text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_ngo_id uuid;
  v_caller_role text;
  v_ngo_status text;
  v_claim public.donation_claims;
  v_donation public.donations;
  v_is_member boolean := false;
  v_is_online boolean := false;
  v_assignment public.member_assignments;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- Verify caller is an NGO Admin
  select m.ngo_id, m.role, n.verification_status
  into v_caller_ngo_id, v_caller_role, v_ngo_status
  from public.ngo_members m
  join public.ngos n on n.id = m.ngo_id
  where m.user_id = auth.uid();

  if v_caller_ngo_id is null or v_caller_role <> 'NGO_ADMIN' then
    raise exception 'Only NGO Admins can assign donation collectors' using errcode = '42501';
  end if;

  if v_ngo_status <> 'VERIFIED' then
    raise exception 'Only verified NGOs can assign collectors' using errcode = '42501';
  end if;

  -- Verify donation claim exists for caller's NGO and is in CLAIMED status
  select * into v_claim
  from public.donation_claims
  where donation_id = p_donation_id and ngo_id = v_caller_ngo_id
  for update;

  if not found then
    raise exception 'Claim record not found for this donation in your NGO' using errcode = 'P0002';
  end if;

  if v_claim.status <> 'CLAIMED' then
    raise exception 'Donation is already received or no longer in claimed state' using errcode = 'P0001';
  end if;

  -- Lock donation row
  select * into v_donation
  from public.donations
  where id = p_donation_id;

  if v_donation.status <> 'CLAIMED' then
    raise exception 'Donation status must be CLAIMED to assign a collector' using errcode = 'P0001';
  end if;

  -- Check if already assigned
  if exists (
    select 1 from public.member_assignments
    where donation_id = p_donation_id and status in ('ASSIGNED', 'IN_PROGRESS')
  ) then
    raise exception 'This donation already has an active collector assigned' using errcode = '23505';
  end if;

  -- Verify target member belongs to the caller's NGO or is an approved volunteer
  select exists (
    select 1 from public.ngo_members
    where ngo_id = v_caller_ngo_id and user_id = p_member_user_id
  ) into v_is_member;

  if not v_is_member then
    select exists (
      select 1 from public.volunteer_ngo_relationships r
      join public.volunteer_profiles vp on vp.id = r.volunteer_profile_id
      where r.ngo_id = v_caller_ngo_id and r.status = 'ACTIVE' and vp.user_id = p_member_user_id
    ) into v_is_member;
  end if;

  if not v_is_member then
    raise exception 'The selected user is not an active member or volunteer of your NGO' using errcode = '42501';
  end if;

  -- Verify target member is currently online
  select coalesce(
    (select is_online from public.member_availability where user_id = p_member_user_id),
    false
  ) into v_is_online;

  if not v_is_online then
    raise exception 'The selected member is currently offline and unavailable for new assignments' using errcode = 'P0001';
  end if;

  -- Insert member_assignments row
  insert into public.member_assignments (
    ngo_id,
    assigned_to,
    assigned_by,
    assignment_type,
    donation_id,
    status,
    notes,
    scheduled_date,
    scheduled_start_time,
    scheduled_end_time
  ) values (
    v_caller_ngo_id,
    p_member_user_id,
    auth.uid(),
    'DONATION_COLLECTION',
    p_donation_id,
    'ASSIGNED',
    p_notes,
    v_donation.available_from::date,
    v_donation.available_from::time,
    v_donation.available_until::time
  ) returning * into v_assignment;

  return jsonb_build_object(
    'assignment_id', v_assignment.id,
    'donation_id', p_donation_id,
    'assigned_to', p_member_user_id,
    'assigned_by', auth.uid(),
    'ngo_id', v_caller_ngo_id,
    'status', v_assignment.status,
    'created_at', v_assignment.created_at
  );
end;
$$;

revoke all on function public.assign_donation_collector(uuid, uuid, text) from public;
grant execute on function public.assign_donation_collector(uuid, uuid, text) to authenticated;

-- 6. Atomic RPC: assign_drive_volunteers
create or replace function public.assign_drive_volunteers(
  p_drive_id uuid,
  p_volunteer_user_ids uuid[],
  p_notes text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_ngo_id uuid;
  v_caller_role text;
  v_drive public.drives;
  v_vol_id uuid;
  v_assigned_count int := 0;
  v_is_online boolean;
  v_registered_count int;
  v_assignment_ids uuid[] := '{}';
  v_new_assignment public.member_assignments;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- Verify caller is an NGO Admin
  select m.ngo_id, m.role
  into v_caller_ngo_id, v_caller_role
  from public.ngo_members m
  where m.user_id = auth.uid();

  if v_caller_ngo_id is null or v_caller_role <> 'NGO_ADMIN' then
    raise exception 'Only NGO Admins can assign volunteers to drives' using errcode = '42501';
  end if;

  -- Lock and verify drive
  select * into v_drive
  from public.drives
  where id = p_drive_id and ngo_id = v_caller_ngo_id
  for update;

  if not found then
    raise exception 'Drive not found or does not belong to your organization' using errcode = 'P0002';
  end if;

  if v_drive.status <> 'PUBLISHED' and v_drive.status <> 'ONGOING' then
    raise exception 'Volunteers can only be assigned to PUBLISHED or ONGOING drives' using errcode = 'P0001';
  end if;

  -- Check current registration count
  select count(*)::int into v_registered_count
  from public.drive_registrations
  where drive_id = p_drive_id and registration_status = 'REGISTERED';

  -- Loop through target volunteers
  foreach v_vol_id in array p_volunteer_user_ids loop
    -- Check capacity
    if (v_registered_count + v_assigned_count) >= v_drive.max_volunteers then
      exit; -- Stop if drive capacity reached
    end if;

    -- Check online availability
    select coalesce(
      (select is_online from public.member_availability where user_id = v_vol_id),
      false
    ) into v_is_online;

    if not v_is_online then
      continue; -- Skip offline candidate without throwing fatal batch error
    end if;

    -- Check and register in drive_registrations
    insert into public.drive_registrations (
      drive_id,
      volunteer_id,
      registration_status,
      attendance_status,
      registered_at
    ) values (
      p_drive_id,
      v_vol_id,
      'REGISTERED',
      'PENDING',
      now()
    ) on conflict (drive_id, volunteer_id) do update
      set registration_status = 'REGISTERED',
          cancelled_at = null,
          registered_at = now();

    -- Create member_assignments record
    insert into public.member_assignments (
      ngo_id,
      assigned_to,
      assigned_by,
      assignment_type,
      drive_id,
      status,
      notes,
      scheduled_date,
      scheduled_start_time,
      scheduled_end_time
    ) values (
      v_caller_ngo_id,
      v_vol_id,
      auth.uid(),
      'DRIVE_TASK',
      p_drive_id,
      'ASSIGNED',
      p_notes,
      v_drive.event_date,
      v_drive.start_time,
      v_drive.end_time
    ) on conflict do nothing
    returning * into v_new_assignment;

    if v_new_assignment.id is not null then
      v_assignment_ids := array_append(v_assignment_ids, v_new_assignment.id);
    end if;

    v_assigned_count := v_assigned_count + 1;
  end loop;

  return jsonb_build_object(
    'drive_id', p_drive_id,
    'assigned_count', v_assigned_count,
    'assignment_ids', v_assignment_ids
  );
end;
$$;

revoke all on function public.assign_drive_volunteers(uuid, uuid[], text) from public;
grant execute on function public.assign_drive_volunteers(uuid, uuid[], text) to authenticated;

-- 7. Atomic RPC: update_member_assignment_status
create or replace function public.update_member_assignment_status(
  p_assignment_id uuid,
  p_status text,
  p_notes text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assignment public.member_assignments;
  v_is_assignee boolean;
  v_is_admin boolean;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if p_status not in ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') then
    raise exception 'Invalid status: %', p_status using errcode = '22023';
  end if;

  select * into v_assignment
  from public.member_assignments
  where id = p_assignment_id
  for update;

  if not found then
    raise exception 'Assignment record not found' using errcode = 'P0002';
  end if;

  v_is_assignee := (v_assignment.assigned_to = auth.uid());
  v_is_admin := public.is_ngo_admin(v_assignment.ngo_id) or public.is_platform_admin();

  if not v_is_assignee and not v_is_admin then
    raise exception 'You do not have permission to update this assignment' using errcode = '42501';
  end if;

  update public.member_assignments
  set status = p_status,
      notes = coalesce(p_notes, notes),
      started_at = case when p_status = 'IN_PROGRESS' and started_at is null then now() else started_at end,
      completed_at = case when p_status in ('COMPLETED', 'CANCELLED') then now() else completed_at end,
      updated_at = now()
  where id = p_assignment_id
  returning * into v_assignment;

  return jsonb_build_object(
    'id', v_assignment.id,
    'status', v_assignment.status,
    'started_at', v_assignment.started_at,
    'completed_at', v_assignment.completed_at,
    'updated_at', v_assignment.updated_at
  );
end;
$$;

revoke all on function public.update_member_assignment_status(uuid, text, text) from public;
grant execute on function public.update_member_assignment_status(uuid, text, text) to authenticated;
