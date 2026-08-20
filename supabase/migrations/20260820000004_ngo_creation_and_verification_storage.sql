-- Atomic NGO creation + verification-proof storage foundation.
--
-- create_ngo() is the single trusted path to create an NGO. It is SECURITY
-- DEFINER and only callable by authenticated (non-admin) users. It enforces:
--   * caller is authenticated
--   * caller is not already a member of an NGO (one NGO per user)
--   * caller is not a platform admin (admins are never tied to an NGO)
--   * the created NGO always starts in PENDING verification
--   * the creator becomes the first NGO_ADMIN
-- Client-supplied verification status / role / membership values are never
-- accepted: they are fixed inside the function.

create or replace function public.create_ngo(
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

  if public.is_platform_admin() then
    raise exception 'Platform admins cannot own NGOs';
  end if;

  if nullif(trim(p_name), '') is null then
    raise exception 'NGO name is required';
  end if;

  if exists (select 1 from public.ngo_members where user_id = auth.uid()) then
    raise exception 'User already belongs to an NGO';
  end if;

  insert into public.ngos (
    name, description, email, phone, address, latitude, longitude,
    verification_status, verification_proof_path
  )
  values (
    trim(p_name), p_description, p_email, p_phone, p_address,
    p_latitude, p_longitude, 'PENDING', p_proof_path
  )
  returning * into v_ngo;

  insert into public.ngo_members (ngo_id, user_id, role)
  values (v_ngo.id, auth.uid(), 'NGO_ADMIN');

  return v_ngo;
end;
$$;

revoke all on function public.create_ngo(text, text, text, text, text, double precision, double precision, text) from public;
grant execute on function public.create_ngo(text, text, text, text, text, double precision, double precision, text) to authenticated;

-- Private storage bucket for NGO verification proof documents.
-- Storage access policies are added when the upload/admin-review flows land.
insert into storage.buckets (id, name, public)
values ('ngo-verification-proofs', 'ngo-verification-proofs', false)
on conflict (id) do nothing;