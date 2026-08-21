-- ResourceBridge: Audit Logging Infrastructure
--
-- Append-only audit logging table for recording meaningful state-changing actions.
-- Fully guarded by Row-Level Security and immutability triggers.

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references public.profiles(id) on delete restrict,
  organization_id uuid references public.ngos(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Target query indexes
create index if not exists idx_audit_logs_actor_user_id on public.audit_logs (actor_user_id);
create index if not exists idx_audit_logs_organization_id on public.audit_logs (organization_id);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);
create index if not exists idx_audit_logs_org_created on public.audit_logs (organization_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Immutability Enforcement (Append-Only Guarantee)
-- -----------------------------------------------------------------------------
create or replace function public.prevent_audit_logs_mutation() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception 'Audit logs are strictly immutable and cannot be updated or deleted.';
end;
$$;

drop trigger if exists trg_prevent_audit_logs_mutation on public.audit_logs;
create trigger trg_prevent_audit_logs_mutation
before update or delete on public.audit_logs
for each row execute function public.prevent_audit_logs_mutation();

-- -----------------------------------------------------------------------------
-- Row-Level Security
-- -----------------------------------------------------------------------------
alter table public.audit_logs enable row level security;

-- Platform Admins can view all audit records
drop policy if exists "Platform admins can view all audit logs" on public.audit_logs;
create policy "Platform admins can view all audit logs"
on public.audit_logs for select
using (public.is_platform_admin());

-- NGO members can view audit logs belonging to their organization
drop policy if exists "NGO members can view their organization audit logs" on public.audit_logs;
create policy "NGO members can view their organization audit logs"
on public.audit_logs for select
using (
  organization_id is not null
  and public.is_ngo_member(organization_id)
);

-- Deny direct modifications from unprivileged roles
revoke update, delete on public.audit_logs from public, anon, authenticated;
