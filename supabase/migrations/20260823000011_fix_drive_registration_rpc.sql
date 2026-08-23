-- Fix registration branch selection: FOUND was overwritten by the capacity count query.
create or replace function public.register_for_drive(p_drive_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_drive public.drives;
  v_registration public.drive_registrations;
  v_count integer;
  v_existing boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select * into v_drive
  from public.drives
  where id = p_drive_id
  for update;

  if not found or v_drive.status <> 'PUBLISHED' then
    raise exception 'This drive is not open for registration';
  end if;

  if v_drive.registration_deadline < now() then
    raise exception 'Registration deadline has passed';
  end if;

  select * into v_registration
  from public.drive_registrations
  where drive_id = p_drive_id and volunteer_id = auth.uid();
  v_existing := found;

  if v_existing and v_registration.registration_status = 'REGISTERED' then
    raise exception 'You are already registered for this drive';
  end if;

  select count(*)::integer into v_count
  from public.drive_registrations
  where drive_id = p_drive_id and registration_status = 'REGISTERED';

  if v_count >= v_drive.max_volunteers then
    raise exception 'Registration is full';
  end if;

  if v_existing then
    update public.drive_registrations
    set registration_status = 'REGISTERED',
        attendance_status = 'PENDING',
        volunteer_hours = 0,
        cancelled_at = null,
        registered_at = now()
    where id = v_registration.id
    returning * into v_registration;
  else
    insert into public.drive_registrations (drive_id, volunteer_id)
    values (p_drive_id, auth.uid())
    returning * into v_registration;
  end if;

  return jsonb_build_object(
    'id', v_registration.id,
    'drive_id', p_drive_id,
    'volunteer_id', auth.uid(),
    'status', v_registration.registration_status
  );
end;
$$;

revoke all on function public.register_for_drive(uuid) from public;
grant execute on function public.register_for_drive(uuid) to authenticated;
