-- Removing a group breaks only the active connection. The group application,
-- group row, and member history remain stored for NGO records.
create or replace function public.remove_volunteer_group_connection(
  p_group_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group public.volunteer_groups;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_group
  from public.volunteer_groups
  where id = p_group_id
  for update;

  if not found then
    raise exception 'Volunteer group connection not found';
  end if;

  if not public.is_ngo_admin(v_group.ngo_id) then
    raise exception 'Only an NGO admin can remove a volunteer group connection' using errcode = '42501';
  end if;

  update public.volunteer_groups
  set status = 'INACTIVE',
      updated_at = now()
  where id = p_group_id;

  update public.volunteer_group_members
  set status = 'INACTIVE'
  where group_id = p_group_id;

  return jsonb_build_object(
    'group_id', v_group.id,
    'ngo_id', v_group.ngo_id,
    'status', 'INACTIVE'
  );
end;
$$;

revoke all on function public.remove_volunteer_group_connection(uuid) from public;
grant execute on function public.remove_volunteer_group_connection(uuid) to authenticated;
