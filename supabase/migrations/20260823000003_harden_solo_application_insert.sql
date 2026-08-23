-- Keep direct client inserts aligned with the service-level verified-NGO guard.
drop policy if exists "volunteer_applications_insert_own" on public.volunteer_applications;

create policy "volunteer_applications_insert_own" on public.volunteer_applications
  for insert to authenticated
  with check (
    applicant_user_id = auth.uid()
    and status = 'PENDING'
    and application_type = 'SOLO'
    and exists (
      select 1 from public.ngos
      where public.ngos.id = ngo_id
        and public.ngos.verification_status = 'VERIFIED'
    )
  );