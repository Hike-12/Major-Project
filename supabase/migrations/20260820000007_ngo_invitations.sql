-- NGO Member Invitations & Acceptance Flow.
--
-- * NGO Admins can invite new members to their NGO.
-- * Invitations are constrained to role 'NGO_MEMBER'.
-- * Unique partial index prevents duplicate active PENDING invitations for the same NGO + email.
-- * Invitations expire after 7 days.
-- * accept_ngo_invitation() atomically verifies the token, user email match,
--   creates the NGO membership, and updates the invitation status.

do $$ begin
  create type public.ngo_invitation_status as enum ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.ngo_invitations (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos (id) on delete cascade,
  email text not null,
  role public.ngo_role not null default 'NGO_MEMBER' check (role = 'NGO_MEMBER'),
  token text not null unique,
  status public.ngo_invitation_status not null default 'PENDING',
  invited_by uuid not null references public.profiles (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  updated_at timestamptz not null default now()
);

comment on table public.ngo_invitations is
  'Persistent record of NGO member invitations with expiration and status lifecycle.';

-- Prevent multiple active pending invitations for the same email in the same NGO
create unique index if not exists idx_ngo_invitations_active_email
  on public.ngo_invitations (ngo_id, lower(email))
  where (status = 'PENDING');

-- Index on token for fast invitation lookup during acceptance
create index if not exists idx_ngo_invitations_token
  on public.ngo_invitations (token);

-- Update timestamp trigger
drop trigger if exists ngo_invitations_set_updated_at on public.ngo_invitations;
create trigger ngo_invitations_set_updated_at
  before update on public.ngo_invitations
  for each row execute function public.set_updated_at();

-- Row Level Security
alter table public.ngo_invitations enable row level security;

drop policy if exists "ngo_invitations_select_same_ngo" on public.ngo_invitations;
create policy "ngo_invitations_select_same_ngo" on public.ngo_invitations
  for select to authenticated
  using (public.is_ngo_member(ngo_id) or public.is_platform_admin());

drop policy if exists "ngo_invitations_insert_admin" on public.ngo_invitations;
create policy "ngo_invitations_insert_admin" on public.ngo_invitations
  for insert to authenticated
  with check (public.is_ngo_admin(ngo_id));

drop policy if exists "ngo_invitations_update_admin" on public.ngo_invitations;
create policy "ngo_invitations_update_admin" on public.ngo_invitations
  for update to authenticated
  using (public.is_ngo_admin(ngo_id))
  with check (public.is_ngo_admin(ngo_id));

drop policy if exists "ngo_invitations_delete_admin" on public.ngo_invitations;
create policy "ngo_invitations_delete_admin" on public.ngo_invitations
  for delete to authenticated
  using (public.is_ngo_admin(ngo_id));

-- Atomic invitation acceptance RPC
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

  -- Ensure profile role is set to NGO
  update public.profiles
  set role = 'NGO', updated_at = now()
  where id = p_user_id;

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

revoke all on function public.accept_ngo_invitation(text, uuid) from public;
grant execute on function public.accept_ngo_invitation(text, uuid) to authenticated;
