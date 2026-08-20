-- Allow controlled role/verification changes from direct database administration.
--
-- The role-escalation and verification-state triggers originally allowed changes
-- only when `auth.role() = 'service_role'` (i.e. requests made through the API
-- gateway with a secret key). Controlled administrative setup can also run
-- directly against the database as the `postgres` role (supabase CLI, pooler,
-- scripts). In that path there is no JWT, so `auth.role()` is NULL and the
-- change would be wrongly rejected. Superuser sessions remain trusted.

create or replace function public.prevent_role_escalation() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if session_user = 'postgres'
       or coalesce(auth.role(), '') = 'service_role'
       or exists (
         select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'PLATFORM_ADMIN'
       ) then
      return new;
    end if;
    raise exception 'Only a platform admin can change user roles';
  end if;
  return new;
end;
$$;

create or replace function public.prevent_verification_self_service() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.verification_status is distinct from old.verification_status
     or new.verification_proof_path is distinct from old.verification_proof_path
     or new.verification_reviewed_by is distinct from old.verification_reviewed_by
     or new.verification_reviewed_at is distinct from old.verification_reviewed_at
     or new.verification_rejection_reason is distinct from old.verification_rejection_reason then
    if session_user = 'postgres'
       or coalesce(auth.role(), '') = 'service_role'
       or public.is_platform_admin() then
      return new;
    end if;
    raise exception 'Only a platform admin can modify NGO verification state';
  end if;
  return new;
end;
$$;