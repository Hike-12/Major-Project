-- NGO Onboarding, Pending Info Updates, and Rejected Resubmission.
--
-- * `resubmit_ngo_verification()` allows an NGO Admin of a REJECTED or PENDING NGO
--   to update their registration details and proof document, returning the NGO to
--   PENDING status and clearing any previous rejection reason.
-- * `update_pending_ngo()` allows an NGO Admin to update details while in PENDING status.
-- * Storage RLS policies ensure proof documents in 'ngo-verification-proofs' remain
--   strictly private (accessible only to platform admins and members of that NGO).

-- Storage policies for the private 'ngo-verification-proofs' bucket
drop policy if exists "ngo_proofs_select_admin" on storage.objects;
create policy "ngo_proofs_select_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'ngo-verification-proofs'
    and public.is_platform_admin()
  );

drop policy if exists "ngo_proofs_select_member" on storage.objects;
create policy "ngo_proofs_select_member" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'ngo-verification-proofs'
    and exists (
      select 1 from public.ngos n
      join public.ngo_members m on m.ngo_id = n.id
      where m.user_id = auth.uid()
        and n.verification_proof_path = name
    )
  );

-- Update trigger to allow legitimate NGO resubmissions from REJECTED -> PENDING by NGO Admins
create or replace function public.prevent_verification_self_service() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.verification_status is distinct from old.verification_status
     or new.verification_proof_path is distinct from old.verification_proof_path
     or new.verification_reviewed_by is distinct from old.verification_reviewed_by
     or new.verification_reviewed_at is distinct from old.verification_reviewed_at
     or new.verification_rejection_reason is distinct from old.verification_rejection_reason then

    -- Always allow platform admins, service_role, or superuser
    if session_user = 'postgres'
       or coalesce(auth.role(), '') = 'service_role'
       or public.is_platform_admin() then
      return new;
    end if;

    -- Allow an NGO Admin to resubmit their rejected/pending NGO back to PENDING (with proof update and cleared rejection reason)
    if old.verification_status in ('REJECTED', 'PENDING')
       and new.verification_status = 'PENDING'
       and new.verification_rejection_reason is null
       and new.verification_reviewed_by is null
       and new.verification_reviewed_at is null
       and public.is_ngo_admin(old.id) then
      return new;
    end if;

    raise exception 'Only a platform admin can modify NGO verification state';
  end if;
  return new;
end;
$$;

-- Atomic NGO verification resubmission function
create or replace function public.resubmit_ngo_verification(
  p_ngo_id uuid,
  p_name text,
  p_description text default null,
  p_email text default null,
  p_phone text default null,
  p_address text default null,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_proof_path text default null
) returns public.ngos
language plpgsql security definer set search_path = ''
as $$
declare
  v_ngo public.ngos;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (
    select 1 from public.ngo_members
    where ngo_id = p_ngo_id and user_id = auth.uid() and role = 'NGO_ADMIN'
  ) then
    raise exception 'Only an NGO admin can update or resubmit verification';
  end if;

  select * into v_ngo from public.ngos where id = p_ngo_id;
  if not found then
    raise exception 'NGO not found';
  end if;

  if v_ngo.verification_status not in ('REJECTED', 'PENDING') then
    raise exception 'Only rejected or pending NGOs can update or resubmit verification';
  end if;

  if nullif(trim(p_name), '') is null then
    raise exception 'NGO name is required';
  end if;

  update public.ngos
  set name = trim(p_name),
      description = p_description,
      email = p_email,
      phone = p_phone,
      address = p_address,
      latitude = p_latitude,
      longitude = p_longitude,
      verification_proof_path = coalesce(p_proof_path, verification_proof_path),
      verification_status = 'PENDING',
      verification_rejection_reason = null,
      verification_reviewed_by = null,
      verification_reviewed_at = null,
      updated_at = now()
  where id = p_ngo_id
  returning * into v_ngo;

  return v_ngo;
end;
$$;

revoke all on function public.resubmit_ngo_verification(uuid, text, text, text, text, text, double precision, double precision, text) from public;
grant execute on function public.resubmit_ngo_verification(uuid, text, text, text, text, text, double precision, double precision, text) to authenticated;
