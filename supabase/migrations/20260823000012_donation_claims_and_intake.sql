-- Migration: Donation Claiming and Resource Intake Foundation
-- Extends donation lifecycle to CLAIMED and RECEIVED.
-- Creates donation_claims and ngo_resources tables with atomic RPCs.

do $$ begin
  alter type public.donation_status add value if not exists 'CLAIMED';
exception when duplicate_object then null;
end $$;

do $$ begin
  alter type public.donation_status add value if not exists 'RECEIVED';
exception when duplicate_object then null;
end $$;

-- 1. donation_claims table
create table if not exists public.donation_claims (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null unique references public.donations(id) on delete restrict,
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  claimed_by uuid not null references public.profiles(id) on delete restrict,
  claimed_at timestamptz not null default now(),
  status text not null default 'CLAIMED' check (status in ('CLAIMED', 'RECEIVED')),
  received_at timestamptz,
  received_by uuid references public.profiles(id) on delete restrict,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_donation_claims_ngo on public.donation_claims(ngo_id, status);
create index if not exists idx_donation_claims_donation on public.donation_claims(donation_id);

drop trigger if exists donation_claims_set_updated_at on public.donation_claims;
create trigger donation_claims_set_updated_at
  before update on public.donation_claims
  for each row execute function public.set_updated_at();

alter table public.donation_claims enable row level security;

drop policy if exists "donation_claims_select_ngo" on public.donation_claims;
create policy "donation_claims_select_ngo" on public.donation_claims
  for select to authenticated
  using (public.is_ngo_member(ngo_id) or public.is_platform_admin());

drop policy if exists "donation_claims_select_donor" on public.donation_claims;
create policy "donation_claims_select_donor" on public.donation_claims
  for select to authenticated
  using (
    exists (
      select 1 from public.donations d
      where d.id = donation_id and d.created_by = auth.uid()
    )
  );

-- 2. ngo_resources table (Available for future beneficiary allocation)
create table if not exists public.ngo_resources (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  donation_id uuid not null unique references public.donations(id) on delete restrict,
  claim_id uuid not null unique references public.donation_claims(id) on delete cascade,
  title text not null,
  category public.donation_type not null,
  description text,
  quantity numeric not null check (quantity > 0),
  unit text not null,
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'ALLOCATED', 'EXHAUSTED')),
  received_at timestamptz not null default now(),
  received_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ngo_resources_ngo on public.ngo_resources(ngo_id, status);

drop trigger if exists ngo_resources_set_updated_at on public.ngo_resources;
create trigger ngo_resources_set_updated_at
  before update on public.ngo_resources
  for each row execute function public.set_updated_at();

alter table public.ngo_resources enable row level security;

drop policy if exists "ngo_resources_select_ngo" on public.ngo_resources;
create policy "ngo_resources_select_ngo" on public.ngo_resources
  for select to authenticated
  using (public.is_ngo_member(ngo_id) or public.is_platform_admin());

-- 3. Atomic RPC: claim_donation
create or replace function public.claim_donation(
  p_donation_id uuid,
  p_notes text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ngo_id uuid;
  v_member_role text;
  v_ngo_status text;
  v_donation public.donations;
  v_claim public.donation_claims;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- Verify caller is an NGO Admin of a verified NGO
  select m.ngo_id, m.role, n.verification_status
  into v_ngo_id, v_member_role, v_ngo_status
  from public.ngo_members m
  join public.ngos n on n.id = m.ngo_id
  where m.user_id = auth.uid();

  if v_ngo_id is null then
    raise exception 'User is not a member of any NGO' using errcode = '42501';
  end if;

  if v_member_role <> 'NGO_ADMIN' then
    raise exception 'Only NGO Admins can claim donations' using errcode = '42501';
  end if;

  if v_ngo_status <> 'VERIFIED' then
    raise exception 'Only verified NGOs can claim donations' using errcode = '42501';
  end if;

  -- Lock donation row
  select * into v_donation
  from public.donations
  where id = p_donation_id
  for update;

  if not found then
    raise exception 'Donation not found';
  end if;

  if v_donation.status = 'CLAIMED' or v_donation.status = 'RECEIVED' then
    raise exception 'This donation has already been claimed.';
  end if;

  if v_donation.status = 'EXPIRED' then
    raise exception 'This donation has expired.';
  end if;

  if v_donation.status = 'CANCELLED' then
    raise exception 'This donation was cancelled by the donor.';
  end if;

  if v_donation.status <> 'ACTIVE' then
    raise exception 'This donation is not available.';
  end if;

  if v_donation.available_until < now() or (v_donation.expiry_at is not null and v_donation.expiry_at < now()) then
    update public.donations set status = 'EXPIRED', updated_at = now() where id = p_donation_id;
    raise exception 'This donation has expired.';
  end if;

  if v_donation.available_from > now() then
    raise exception 'This donation is not yet available.';
  end if;

  if exists (select 1 from public.donation_claims where donation_id = p_donation_id) then
    raise exception 'This donation has already been claimed.';
  end if;

  -- Insert claim
  insert into public.donation_claims (
    donation_id,
    ngo_id,
    claimed_by,
    claimed_at,
    status,
    notes
  ) values (
    p_donation_id,
    v_ngo_id,
    auth.uid(),
    now(),
    'CLAIMED',
    p_notes
  ) returning * into v_claim;

  -- Update donation state
  update public.donations
  set status = 'CLAIMED',
      updated_at = now()
  where id = p_donation_id;

  return jsonb_build_object(
    'claim_id', v_claim.id,
    'donation_id', p_donation_id,
    'ngo_id', v_ngo_id,
    'claimed_by', auth.uid(),
    'claimed_at', v_claim.claimed_at,
    'status', v_claim.status
  );
end;
$$;

revoke all on function public.claim_donation(uuid, text) from public;
grant execute on function public.claim_donation(uuid, text) to authenticated;

-- 4. Atomic RPC: confirm_donation_receipt
create or replace function public.confirm_donation_receipt(
  p_donation_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ngo_id uuid;
  v_member_role text;
  v_claim public.donation_claims;
  v_donation public.donations;
  v_resource public.ngo_resources;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- Verify caller is an NGO Admin
  select m.ngo_id, m.role
  into v_ngo_id, v_member_role
  from public.ngo_members m
  where m.user_id = auth.uid();

  if v_ngo_id is null then
    raise exception 'User is not a member of any NGO' using errcode = '42501';
  end if;

  if v_member_role <> 'NGO_ADMIN' then
    raise exception 'Only NGO Admins can confirm donation receipt' using errcode = '42501';
  end if;

  -- Lock claim row
  select * into v_claim
  from public.donation_claims
  where donation_id = p_donation_id
  for update;

  if not found then
    raise exception 'Claim record not found for this donation.';
  end if;

  if v_claim.ngo_id <> v_ngo_id then
    raise exception 'You cannot confirm receipt for a donation claimed by another organization.' using errcode = '42501';
  end if;

  if v_claim.status = 'RECEIVED' then
    raise exception 'Donation receipt has already been confirmed.';
  end if;

  if v_claim.status <> 'CLAIMED' then
    raise exception 'Donation is not in a claimed state.';
  end if;

  -- Lock donation row
  select * into v_donation
  from public.donations
  where id = p_donation_id
  for update;

  -- Update claim to RECEIVED
  update public.donation_claims
  set status = 'RECEIVED',
      received_at = now(),
      received_by = auth.uid(),
      updated_at = now()
  where id = v_claim.id
  returning * into v_claim;

  -- Update donation to RECEIVED
  update public.donations
  set status = 'RECEIVED',
      updated_at = now()
  where id = p_donation_id;

  -- Insert NGO Resource record
  insert into public.ngo_resources (
    ngo_id,
    donation_id,
    claim_id,
    title,
    category,
    description,
    quantity,
    unit,
    status,
    received_at,
    received_by
  ) values (
    v_ngo_id,
    p_donation_id,
    v_claim.id,
    v_donation.title,
    v_donation.donation_type,
    v_donation.description,
    v_donation.quantity,
    v_donation.unit,
    'AVAILABLE',
    now(),
    auth.uid()
  ) returning * into v_resource;

  return jsonb_build_object(
    'claim_id', v_claim.id,
    'donation_id', p_donation_id,
    'resource_id', v_resource.id,
    'ngo_id', v_ngo_id,
    'received_by', auth.uid(),
    'received_at', v_claim.received_at,
    'status', v_claim.status
  );
end;
$$;

revoke all on function public.confirm_donation_receipt(uuid) from public;
grant execute on function public.confirm_donation_receipt(uuid) to authenticated;
