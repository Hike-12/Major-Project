-- NGO records and NGO membership.
--
-- * A user belongs to exactly ONE NGO (ngo_members.user_id is UNIQUE).
-- * NGO Admin / NGO Member are the only NGO roles (enum on ngo_members.role).
-- * NGO verification state (PENDING / VERIFIED / REJECTED) is owned by platform
--   admins. NGO users can never change it (see prevent_verification_self_service).
-- * Direct INSERT into ngos / ngo_members is not exposed to authenticated users;
--   NGO creation happens atomically through the create_ngo() RPC.

create table public.ngos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  email text,
  phone text,
  address text,
  latitude double precision,
  longitude double precision,
  verification_status public.ngo_verification_status not null default 'PENDING',
  verification_proof_path text,
  verification_reviewed_by uuid references public.profiles (id),
  verification_reviewed_at timestamptz,
  verification_rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ngos_latitude_range check (latitude is null or (latitude between -90 and 90)),
  constraint ngos_longitude_range check (longitude is null or (longitude between -180 and 180))
);

comment on table public.ngos is
  'NGO records. Verification state and proof are managed exclusively by platform admins.';

create trigger ngos_set_updated_at
  before update on public.ngos
  for each row execute function public.set_updated_at();

-- NGO members cannot verify themselves or alter verification metadata. Only a
-- platform admin (or the service role) may change verification-related columns.
create or replace function public.prevent_verification_self_service() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.verification_status is distinct from old.verification_status
     or new.verification_proof_path is distinct from old.verification_proof_path
     or new.verification_reviewed_by is distinct from old.verification_reviewed_by
     or new.verification_reviewed_at is distinct from old.verification_reviewed_at
     or new.verification_rejection_reason is distinct from old.verification_rejection_reason then
    if coalesce(auth.role(), '') = 'service_role' or public.is_platform_admin() then
      return new;
    end if;
    raise exception 'Only a platform admin can modify NGO verification state';
  end if;
  return new;
end;
$$;

create trigger ngos_prevent_verification_self_service
  before update on public.ngos
  for each row execute function public.prevent_verification_self_service();

create table public.ngo_members (
  ngo_id uuid not null references public.ngos (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.ngo_role not null default 'NGO_MEMBER',
  created_at timestamptz not null default now(),
  primary key (ngo_id, user_id),
  constraint ngo_members_one_ngo_per_user unique (user_id)
);

comment on table public.ngo_members is
  'Membership of a user in exactly one NGO. A user can never belong to more than one NGO (unique user_id).';

-- Authorization helpers (SECURITY DEFINER to avoid RLS recursion).
-- These depend on ngo_members, so they are created here after the table.

create or replace function public.user_ngo_id() returns uuid
language sql security definer set search_path = '' stable
as $$
  select m.ngo_id from public.ngo_members m
  where m.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_ngo_member(p_ngo_id uuid) returns boolean
language sql security definer set search_path = '' stable
as $$
  select exists (
    select 1 from public.ngo_members m
    where m.ngo_id = p_ngo_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_ngo_admin(p_ngo_id uuid) returns boolean
language sql security definer set search_path = '' stable
as $$
  select exists (
    select 1 from public.ngo_members m
    where m.ngo_id = p_ngo_id and m.user_id = auth.uid() and m.role = 'NGO_ADMIN'
  );
$$;

alter table public.ngos enable row level security;
alter table public.ngo_members enable row level security;

-- ngos: members of the NGO and platform admins can read; members may update
-- non-verification information (verification columns are trigger-guarded).
create policy "ngos_select_member" on public.ngos
  for select to authenticated
  using (public.is_ngo_member(id));

create policy "ngos_select_admin" on public.ngos
  for select to authenticated
  using (public.is_platform_admin());

create policy "ngos_update_member" on public.ngos
  for update to authenticated
  using (public.is_ngo_member(id));

create policy "ngos_update_admin" on public.ngos
  for update to authenticated
  using (public.is_platform_admin());

-- ngo_members: read own membership, read same-NGO members, or read as admin.
-- Updates are restricted to NGO admins of the same NGO (prevents member
-- self-promotion). No INSERT/DELETE policies: membership changes only happen
-- through trusted server-side flows (create_ngo RPC today, member management later).
create policy "ngo_members_select_own" on public.ngo_members
  for select to authenticated
  using (user_id = auth.uid());

create policy "ngo_members_select_same_ngo" on public.ngo_members
  for select to authenticated
  using (public.is_ngo_member(ngo_id));

create policy "ngo_members_select_admin" on public.ngo_members
  for select to authenticated
  using (public.is_platform_admin());

create policy "ngo_members_update_same_ngo_admin" on public.ngo_members
  for update to authenticated
  using (public.is_ngo_admin(ngo_id))
  with check (public.is_ngo_admin(ngo_id));

-- Deferred from the profiles migration: members of the same NGO may read each
-- other's profiles. Created here because it references ngo_members.
create policy "profiles_select_ngo_members" on public.profiles
  for select to authenticated
  using (
    exists (
      select 1 from public.ngo_members m
      where m.user_id = auth.uid()
        and exists (
          select 1 from public.ngo_members m2
          where m2.ngo_id = m.ngo_id and m2.user_id = profiles.id
        )
    )
  );