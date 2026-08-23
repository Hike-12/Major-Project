-- Removing a volunteer breaks only the active connection. Application and
-- volunteer profile history remain available for audit and future review.
create or replace function public.remove_volunteer_connection(
  p_relationship_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_relationship public.volunteer_ngo_relationships;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_relationship
  from public.volunteer_ngo_relationships
  where id = p_relationship_id
  for update;

  if not found then
    raise exception 'Volunteer connection not found';
  end if;

  if not public.is_ngo_admin(v_relationship.ngo_id) then
    raise exception 'Only an NGO admin can remove a volunteer connection' using errcode = '42501';
  end if;

  update public.volunteer_ngo_relationships
  set status = 'INACTIVE'
  where id = p_relationship_id;

  return jsonb_build_object(
    'relationship_id', v_relationship.id,
    'ngo_id', v_relationship.ngo_id,
    'status', 'INACTIVE'
  );
end;
$$;

revoke all on function public.remove_volunteer_connection(uuid) from public;
grant execute on function public.remove_volunteer_connection(uuid) to authenticated;