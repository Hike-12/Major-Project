-- Store the intended duration for both solo and group volunteer applications.
alter table public.volunteer_applications
  add column if not exists duration_value numeric(5, 1),
  add column if not exists duration_unit text;

alter table public.volunteer_group_applications
  add column if not exists duration_value numeric(5, 1),
  add column if not exists duration_unit text;

alter table public.volunteer_applications
  add constraint volunteer_applications_duration_check
  check (duration_value is null or (duration_value > 0 and duration_value <= 120));

alter table public.volunteer_group_applications
  add constraint volunteer_group_applications_duration_check
  check (duration_value is null or (duration_value > 0 and duration_value <= 120));
