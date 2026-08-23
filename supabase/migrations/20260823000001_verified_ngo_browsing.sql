-- Allow authenticated users to browse verified NGOs without exposing
-- pending, rejected, suspended, or verification-proof records.
create policy "ngos_select_verified_browse" on public.ngos
  for select to authenticated
  using (verification_status = 'VERIFIED');