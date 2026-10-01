-- Slum Cluster reference data for geospatial community mapping.
--
-- * Public dataset sourced from SRA Mumbai slum cluster records.
-- * Contains ~2,597 cluster records with approximate ward-level coordinates.
-- * Population figures are ESTIMATES derived from 2011 Census ward-level data.
-- * Coordinates are ward-level approximations, NOT exact cluster centroids.
-- * Read-only reference table — NGOs and admins view; no user-generated content.

create table if not exists public.slum_clusters (
  id                     uuid primary key default gen_random_uuid(),
  cluster_id             text unique not null,
  slum_name              text,
  ward                   text not null,
  village_division       text,
  taluka                 text,
  shape_area_sq_m        double precision,
  shape_area_acres       double precision,
  latitude               double precision not null,
  longitude              double precision not null,
  coordinate_source      text,
  estimated_population   integer,
  estimated_male_pop     integer,
  estimated_female_pop   integer,
  estimated_sex_ratio    double precision,
  population_method      text,
  population_year        text,
  population_warning     text,
  data_status            text not null default 'ACTIVE',
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint slum_clusters_latitude_range check (latitude between -90 and 90),
  constraint slum_clusters_longitude_range check (longitude between -180 and 180)
);

comment on table public.slum_clusters is
  'Reference dataset of Mumbai slum cluster locations for community mapping and resource targeting.';

-- Geospatial index for map layer queries
create index if not exists idx_slum_clusters_geospatial
  on public.slum_clusters (latitude, longitude)
  where data_status = 'ACTIVE' and latitude is not null and longitude is not null;

-- Ward-based lookup
create index if not exists idx_slum_clusters_ward
  on public.slum_clusters (ward);

-- Update timestamp trigger (reuse existing function)
drop trigger if exists slum_clusters_set_updated_at on public.slum_clusters;
create trigger slum_clusters_set_updated_at
  before update on public.slum_clusters
  for each row execute function public.set_updated_at();

-- Row Level Security — public read, admin-only write
alter table public.slum_clusters enable row level security;

drop policy if exists "slum_clusters_public_read" on public.slum_clusters;
create policy "slum_clusters_public_read" on public.slum_clusters
  for select to authenticated, anon
  using (data_status = 'ACTIVE');

drop policy if exists "slum_clusters_admin_insert" on public.slum_clusters;
create policy "slum_clusters_admin_insert" on public.slum_clusters
  for insert to authenticated
  with check (public.is_platform_admin());

drop policy if exists "slum_clusters_admin_update" on public.slum_clusters;
create policy "slum_clusters_admin_update" on public.slum_clusters
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "slum_clusters_admin_delete" on public.slum_clusters;
create policy "slum_clusters_admin_delete" on public.slum_clusters
  for delete to authenticated
  using (public.is_platform_admin());
