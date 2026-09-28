-- Migration: 20260824000001_resource_allocation_and_distribution.sql
-- Resource Allocation, Beneficiary Distribution & Concurrency-Safe Inventory Management

-- 1. Extend ngo_resources with allocated_quantity tracking
alter table public.ngo_resources
  add column if not exists allocated_quantity numeric not null default 0;

-- Ensure constraints on allocated_quantity and status
do $$ begin
  alter table public.ngo_resources
    add constraint ngo_resources_allocated_bounds
    check (allocated_quantity >= 0 and allocated_quantity <= quantity);
exception
  when duplicate_object then null;
end $$;

-- Update status check constraint on ngo_resources to include PARTIALLY_ALLOCATED
alter table public.ngo_resources drop constraint if exists ngo_resources_status_check;
alter table public.ngo_resources
  add constraint ngo_resources_status_check
  check (status in ('AVAILABLE', 'PARTIALLY_ALLOCATED', 'ALLOCATED', 'EXHAUSTED'));

-- 2. Create resource_allocations table
create table if not exists public.resource_allocations (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  resource_id uuid not null references public.ngo_resources(id) on delete restrict,
  beneficiary_id uuid not null references public.beneficiaries(id) on delete restrict,
  allocated_by uuid not null references public.profiles(id) on delete restrict,
  quantity numeric not null check (quantity > 0),
  unit text not null,
  status text not null default 'COMPLETED' check (status in ('ALLOCATED', 'DISTRIBUTED', 'COMPLETED', 'CANCELLED')),
  notes text,
  allocated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resource_allocations_ngo
  on public.resource_allocations(ngo_id, allocated_at desc);
create index if not exists idx_resource_allocations_resource
  on public.resource_allocations(resource_id);
create index if not exists idx_resource_allocations_beneficiary
  on public.resource_allocations(beneficiary_id);

drop trigger if exists resource_allocations_set_updated_at on public.resource_allocations;
create trigger resource_allocations_set_updated_at
  before update on public.resource_allocations
  for each row execute function public.set_updated_at();

alter table public.resource_allocations enable row level security;

drop policy if exists "resource_allocations_select_ngo" on public.resource_allocations;
create policy "resource_allocations_select_ngo" on public.resource_allocations
  for select to authenticated
  using (public.is_ngo_member(ngo_id) or public.is_platform_admin());

drop policy if exists "resource_allocations_insert_admin" on public.resource_allocations;
create policy "resource_allocations_insert_admin" on public.resource_allocations
  for insert to authenticated
  with check (public.is_ngo_admin(ngo_id));

-- 3. Create resource_distributions table (Completed assistance records)
create table if not exists public.resource_distributions (
  id uuid primary key default gen_random_uuid(),
  allocation_id uuid not null unique references public.resource_allocations(id) on delete cascade,
  ngo_id uuid not null references public.ngos(id) on delete cascade,
  resource_id uuid not null references public.ngo_resources(id) on delete restrict,
  donation_id uuid not null references public.donations(id) on delete restrict,
  beneficiary_id uuid not null references public.beneficiaries(id) on delete restrict,
  distributed_by uuid not null references public.profiles(id) on delete restrict,
  category public.donation_type not null,
  quantity numeric not null check (quantity > 0),
  unit text not null,
  status text not null default 'COMPLETED' check (status in ('COMPLETED', 'CANCELLED')),
  notes text,
  distributed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resource_distributions_ngo
  on public.resource_distributions(ngo_id, distributed_at desc);
create index if not exists idx_resource_distributions_beneficiary
  on public.resource_distributions(beneficiary_id, distributed_at desc);
create index if not exists idx_resource_distributions_resource
  on public.resource_distributions(resource_id);
create index if not exists idx_resource_distributions_donation
  on public.resource_distributions(donation_id);
create index if not exists idx_resource_distributions_category_date
  on public.resource_distributions(category, distributed_at desc);

drop trigger if exists resource_distributions_set_updated_at on public.resource_distributions;
create trigger resource_distributions_set_updated_at
  before update on public.resource_distributions
  for each row execute function public.set_updated_at();

alter table public.resource_distributions enable row level security;

drop policy if exists "resource_distributions_select_ngo" on public.resource_distributions;
create policy "resource_distributions_select_ngo" on public.resource_distributions
  for select to authenticated
  using (public.is_ngo_member(ngo_id) or public.is_platform_admin());

drop policy if exists "resource_distributions_insert_admin" on public.resource_distributions;
create policy "resource_distributions_insert_admin" on public.resource_distributions
  for insert to authenticated
  with check (public.is_ngo_admin(ngo_id));

-- 4. RPC: check_beneficiary_recent_assistance
-- Checks cross-NGO assistance history safely with zero PII leakage
create or replace function public.check_beneficiary_recent_assistance(
  p_beneficiary_id uuid,
  p_days integer default 30
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_ngo_id uuid;
  v_beneficiary public.beneficiaries;
  v_records jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select m.ngo_id into v_caller_ngo_id
  from public.ngo_members m
  where m.user_id = auth.uid();

  if v_caller_ngo_id is null and not public.is_platform_admin() then
    raise exception 'User is not a member of any NGO' using errcode = '42501';
  end if;

  select * into v_beneficiary
  from public.beneficiaries
  where id = p_beneficiary_id;

  if not found then
    raise exception 'Beneficiary not found';
  end if;

  -- Caller must belong to the beneficiary's NGO or be platform admin
  if v_beneficiary.ngo_id <> v_caller_ngo_id and not public.is_platform_admin() then
    raise exception 'Beneficiary belongs to another organization' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'category', d.category,
        'quantity', d.quantity,
        'unit', d.unit,
        'distributed_at', d.distributed_at,
        'ngo_name', case when d.ngo_id = v_caller_ngo_id then n.name else 'Another Verified NGO' end,
        'is_own_ngo', (d.ngo_id = v_caller_ngo_id)
      ) order by d.distributed_at desc
    ),
    '[]'::jsonb
  ) into v_records
  from public.resource_distributions d
  join public.ngos n on n.id = d.ngo_id
  where (
    d.beneficiary_id = p_beneficiary_id
    or (
      v_beneficiary.phone is not null
      and length(trim(v_beneficiary.phone)) >= 7
      and d.beneficiary_id in (
        select b.id from public.beneficiaries b
        where b.phone = v_beneficiary.phone
      )
    )
  )
  and d.status = 'COMPLETED'
  and d.distributed_at >= (now() - (p_days || ' days')::interval);

  return jsonb_build_object(
    'has_recent_assistance', (jsonb_array_length(v_records) > 0),
    'count', jsonb_array_length(v_records),
    'records', v_records
  );
end;
$$;

revoke all on function public.check_beneficiary_recent_assistance(uuid, integer) from public;
grant execute on function public.check_beneficiary_recent_assistance(uuid, integer) to authenticated;

-- 5. RPC: get_beneficiary_assistance_history
-- Full assistance history for a beneficiary, accessible to their managing NGO
create or replace function public.get_beneficiary_assistance_history(
  p_beneficiary_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_ngo_id uuid;
  v_beneficiary public.beneficiaries;
  v_history jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select m.ngo_id into v_caller_ngo_id
  from public.ngo_members m
  where m.user_id = auth.uid();

  if v_caller_ngo_id is null and not public.is_platform_admin() then
    raise exception 'User is not a member of any NGO' using errcode = '42501';
  end if;

  select * into v_beneficiary
  from public.beneficiaries
  where id = p_beneficiary_id;

  if not found then
    raise exception 'Beneficiary not found';
  end if;

  if v_beneficiary.ngo_id <> v_caller_ngo_id and not public.is_platform_admin() then
    raise exception 'Beneficiary belongs to another organization' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'category', d.category,
        'quantity', d.quantity,
        'unit', d.unit,
        'distributed_at', d.distributed_at,
        'ngo_name', case when d.ngo_id = v_caller_ngo_id then n.name else 'Another Verified NGO' end,
        'is_own_ngo', (d.ngo_id = v_caller_ngo_id),
        'resource_title', case when d.ngo_id = v_caller_ngo_id then r.title else 'Relief Supplies' end,
        'distributed_by_name', case when d.ngo_id = v_caller_ngo_id then p.full_name else 'Staff Member' end,
        'notes', case when d.ngo_id = v_caller_ngo_id then d.notes else null end
      ) order by d.distributed_at desc
    ),
    '[]'::jsonb
  ) into v_history
  from public.resource_distributions d
  join public.ngos n on n.id = d.ngo_id
  join public.ngo_resources r on r.id = d.resource_id
  join public.profiles p on p.id = d.distributed_by
  where (
    d.beneficiary_id = p_beneficiary_id
    or (
      v_beneficiary.phone is not null
      and length(trim(v_beneficiary.phone)) >= 7
      and d.beneficiary_id in (
        select b.id from public.beneficiaries b
        where b.phone = v_beneficiary.phone
      )
    )
  )
  and d.status = 'COMPLETED';

  return v_history;
end;
$$;

revoke all on function public.get_beneficiary_assistance_history(uuid) from public;
grant execute on function public.get_beneficiary_assistance_history(uuid) to authenticated;

-- 6. Atomic RPC: allocate_and_distribute_resource
-- Guarantees atomic quantity consumption, concurrency safety, duplicate checking, and lineage
create or replace function public.allocate_and_distribute_resource(
  p_resource_id uuid,
  p_beneficiary_id uuid,
  p_quantity numeric,
  p_notes text default null,
  p_override_duplicate boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ngo_id uuid;
  v_member_role text;
  v_ngo_status text;
  v_resource public.ngo_resources;
  v_beneficiary public.beneficiaries;
  v_remaining numeric;
  v_new_allocated numeric;
  v_new_status text;
  v_recent_dist record;
  v_allocation public.resource_allocations;
  v_distribution public.resource_distributions;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- 1. Assert NGO Admin role of verified NGO
  select m.ngo_id, m.role, n.verification_status
  into v_ngo_id, v_member_role, v_ngo_status
  from public.ngo_members m
  join public.ngos n on n.id = m.ngo_id
  where m.user_id = auth.uid();

  if v_ngo_id is null then
    raise exception 'User is not a member of any NGO' using errcode = '42501';
  end if;

  if v_member_role <> 'NGO_ADMIN' then
    raise exception 'Only NGO Admins can allocate resources' using errcode = '42501';
  end if;

  if v_ngo_status <> 'VERIFIED' then
    raise exception 'Only verified NGOs can allocate resources' using errcode = '42501';
  end if;

  -- 2. Validate requested quantity
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Allocation quantity must be greater than zero';
  end if;

  -- 3. Lock resource row with FOR UPDATE for strict concurrency protection
  select * into v_resource
  from public.ngo_resources
  where id = p_resource_id
  for update;

  if not found then
    raise exception 'Resource not found';
  end if;

  if v_resource.ngo_id <> v_ngo_id then
    raise exception 'Resource belongs to another organization' using errcode = '42501';
  end if;

  v_remaining := v_resource.quantity - v_resource.allocated_quantity;

  if p_quantity > v_remaining then
    raise exception 'Insufficient quantity remaining. Available: %, requested: %', v_remaining, p_quantity;
  end if;

  -- 4. Validate beneficiary exists, belongs to same NGO, and is ACTIVE
  select * into v_beneficiary
  from public.beneficiaries
  where id = p_beneficiary_id;

  if not found then
    raise exception 'Beneficiary not found';
  end if;

  if v_beneficiary.ngo_id <> v_ngo_id then
    raise exception 'Beneficiary belongs to another organization' using errcode = '42501';
  end if;

  if v_beneficiary.status <> 'ACTIVE' then
    raise exception 'Cannot allocate resources to an inactive beneficiary';
  end if;

  -- 5. Cross-NGO duplicate assistance check within 30 days
  select d.id, d.ngo_id, n.name as ngo_name, d.category, d.quantity, d.unit, d.distributed_at
  into v_recent_dist
  from public.resource_distributions d
  join public.ngos n on n.id = d.ngo_id
  where (
    d.beneficiary_id = p_beneficiary_id
    or (
      v_beneficiary.phone is not null
      and length(trim(v_beneficiary.phone)) >= 7
      and d.beneficiary_id in (
        select b.id from public.beneficiaries b
        where b.phone = v_beneficiary.phone
      )
    )
  )
  and d.status = 'COMPLETED'
  and d.distributed_at >= (now() - interval '30 days')
  order by d.distributed_at desc
  limit 1;

  if v_recent_dist.id is not null and not p_override_duplicate then
    raise exception 'DUPLICATE_ASSISTANCE_WARNING: Beneficiary recently received % % of % assistance on % from %. Explicit confirmation is required to proceed.',
      v_recent_dist.quantity,
      v_recent_dist.unit,
      v_recent_dist.category,
      to_char(v_recent_dist.distributed_at, 'YYYY-MM-DD'),
      case when v_recent_dist.ngo_id = v_ngo_id then v_recent_dist.ngo_name else 'another organization' end;
  end if;

  -- 6. Atomically update resource quantity and state
  v_new_allocated := v_resource.allocated_quantity + p_quantity;
  v_new_status := case
    when v_new_allocated >= v_resource.quantity then 'ALLOCATED'
    else 'PARTIALLY_ALLOCATED'
  end;

  update public.ngo_resources
  set allocated_quantity = v_new_allocated,
      status = v_new_status,
      updated_at = now()
  where id = p_resource_id;

  -- 7. Insert allocation record
  insert into public.resource_allocations (
    ngo_id,
    resource_id,
    beneficiary_id,
    allocated_by,
    quantity,
    unit,
    status,
    notes,
    allocated_at
  ) values (
    v_ngo_id,
    p_resource_id,
    p_beneficiary_id,
    auth.uid(),
    p_quantity,
    v_resource.unit,
    'COMPLETED',
    p_notes,
    now()
  ) returning * into v_allocation;

  -- 8. Insert distribution record
  insert into public.resource_distributions (
    allocation_id,
    ngo_id,
    resource_id,
    donation_id,
    beneficiary_id,
    distributed_by,
    category,
    quantity,
    unit,
    status,
    notes,
    distributed_at
  ) values (
    v_allocation.id,
    v_ngo_id,
    p_resource_id,
    v_resource.donation_id,
    p_beneficiary_id,
    auth.uid(),
    v_resource.category,
    p_quantity,
    v_resource.unit,
    'COMPLETED',
    p_notes,
    now()
  ) returning * into v_distribution;

  return jsonb_build_object(
    'allocation_id', v_allocation.id,
    'distribution_id', v_distribution.id,
    'resource_id', p_resource_id,
    'donation_id', v_resource.donation_id,
    'beneficiary_id', p_beneficiary_id,
    'beneficiary_name', v_beneficiary.full_name,
    'ngo_id', v_ngo_id,
    'category', v_resource.category,
    'quantity', p_quantity,
    'unit', v_resource.unit,
    'total_quantity', v_resource.quantity,
    'allocated_quantity', v_new_allocated,
    'remaining_quantity', (v_resource.quantity - v_new_allocated),
    'status', v_distribution.status,
    'distributed_at', v_distribution.distributed_at,
    'notes', p_notes
  );
end;
$$;

revoke all on function public.allocate_and_distribute_resource(uuid, uuid, numeric, text, boolean) from public;
grant execute on function public.allocate_and_distribute_resource(uuid, uuid, numeric, text, boolean) to authenticated;
