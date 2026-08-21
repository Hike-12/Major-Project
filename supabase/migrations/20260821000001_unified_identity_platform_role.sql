-- ResourceBridge: Evolve user_platform_role enum to unified identity model ('USER', 'PLATFORM_ADMIN').
--
-- Platform roles:
--   * PLATFORM_ADMIN -> Global system administrator
--   * USER           -> Base authenticated platform user (can volunteer, donate, or belong to 1 NGO)
-- NGO roles (NGO_ADMIN / NGO_MEMBER) live on ngo_members.

do $$
begin
  -- 1. Check if 'NGO' exists in the enum and 'USER' does not
  if exists (
    select 1 from pg_enum e 
    join pg_type t on t.oid = e.enumtypid 
    where t.typname = 'user_platform_role' and e.enumlabel = 'NGO'
  ) and not exists (
    select 1 from pg_enum e 
    join pg_type t on t.oid = e.enumtypid 
    where t.typname = 'user_platform_role' and e.enumlabel = 'USER'
  ) then
    -- Rename enum value 'NGO' to 'USER'
    alter type public.user_platform_role rename value 'NGO' to 'USER';
  else
    -- If 'USER' is not in enum, add it
    if not exists (
      select 1 from pg_enum e 
      join pg_type t on t.oid = e.enumtypid 
      where t.typname = 'user_platform_role' and e.enumlabel = 'USER'
    ) then
      alter type public.user_platform_role add value 'USER' before 'PLATFORM_ADMIN';
    end if;
  end if;
end $$;

-- 2. Ensure any existing profiles with 'NGO' role are updated to 'USER'
update public.profiles set role = 'USER' where role::text = 'NGO';

-- 3. Set the default role on profiles table to 'USER'
alter table public.profiles alter column role set default 'USER'::public.user_platform_role;

-- 4. Update handle_new_user() trigger to default to 'USER'
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), new.email, ''),
    'USER'
  );
  return new;
end;
$$;

-- 5. Update accept_ngo_invitation() RPC to ensure profile role is 'USER'
create or replace function public.accept_ngo_invitation(
  p_token text,
  p_user_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_invite public.ngo_invitations;
  v_user_email text;
  v_ngo public.ngos;
begin
  -- Find invitation by token with row lock
  select * into v_invite from public.ngo_invitations
  where token = p_token
  for update;

  if not found then
    raise exception 'Invalid or non-existent invitation token.';
  end if;

  if v_invite.status = 'ACCEPTED' then
    raise exception 'This invitation has already been accepted.';
  end if;

  if v_invite.status = 'CANCELLED' then
    raise exception 'This invitation has been cancelled by the organization.';
  end if;

  if v_invite.status = 'EXPIRED' or v_invite.expires_at <= now() then
    update public.ngo_invitations
    set status = 'EXPIRED', updated_at = now()
    where id = v_invite.id;
    raise exception 'This invitation has expired.';
  end if;

  -- Verify user exists in auth.users
  select email into v_user_email from auth.users where id = p_user_id;
  if v_user_email is null then
    raise exception 'User not found.';
  end if;

  -- Verify email matches (case-insensitive)
  if lower(trim(v_user_email)) != lower(trim(v_invite.email)) then
    raise exception 'Authenticated email does not match the invited email address.';
  end if;

  -- Check if user already belongs to ANY NGO
  if exists (select 1 from public.ngo_members where user_id = p_user_id) then
    raise exception 'User is already a member of an NGO.';
  end if;

  -- Check if NGO exists
  select * into v_ngo from public.ngos where id = v_invite.ngo_id;
  if not found then
    raise exception 'Inviting NGO no longer exists.';
  end if;

  -- Ensure profile role is set to USER
  update public.profiles
  set role = 'USER', updated_at = now()
  where id = p_user_id and role != 'PLATFORM_ADMIN';

  -- Insert NGO membership atomically with role NGO_MEMBER
  insert into public.ngo_members (ngo_id, user_id, role)
  values (v_invite.ngo_id, p_user_id, 'NGO_MEMBER');

  -- Mark invitation as ACCEPTED
  update public.ngo_invitations
  set status = 'ACCEPTED',
      accepted_at = now(),
      updated_at = now()
  where id = v_invite.id;

  return jsonb_build_object(
    'invitation_id', v_invite.id,
    'ngo_id', v_invite.ngo_id,
    'ngo_name', v_ngo.name,
    'user_id', p_user_id,
    'role', 'NGO_MEMBER'
  );
end;
$$;
