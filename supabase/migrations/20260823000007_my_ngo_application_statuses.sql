-- Return only the current user's application and active relationship status.
-- This avoids recursive RLS evaluation across volunteer profile/relationship policies.
create or replace function public.my_ngo_application_statuses()
returns jsonb
language sql
security definer
set search_path = ''
stable
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ngo_id', ngo_id, 'status', status)), '[]'::jsonb)
  from (
    select r.ngo_id, 'ACTIVE'::text as status
    from public.volunteer_ngo_relationships r
    join public.volunteer_profiles p on p.id = r.volunteer_profile_id
    where p.user_id = auth.uid() and r.status = 'ACTIVE'
    union all
    select a.ngo_id, a.status
    from public.volunteer_applications a
    where a.applicant_user_id = auth.uid()
      and a.status in ('PENDING', 'CHANGES_REQUESTED')
    union all
    select a.ngo_id, a.status
    from public.volunteer_group_applications a
    where a.submitted_by = auth.uid()
      and a.status in ('PENDING', 'CHANGES_REQUESTED')
    union all
    select a.ngo_id, 'ACTIVE'::text
    from public.volunteer_groups g
    join public.volunteer_group_applications a on a.id = g.application_id
    where a.submitted_by = auth.uid() and g.status = 'ACTIVE'
  ) statuses;
$$;

revoke all on function public.my_ngo_application_statuses() from public;
grant execute on function public.my_ngo_application_statuses() to authenticated;