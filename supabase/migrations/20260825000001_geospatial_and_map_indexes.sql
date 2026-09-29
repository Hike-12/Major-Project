-- Geospatial indexes and coordinate optimization for map visualization.
-- Adds composite spatial bounding indexes for fast lat/long range queries across
-- donations, ngos, beneficiaries, and drives.

-- 1. Index on active donations with valid coordinates
create index if not exists idx_donations_geospatial
  on public.donations (status, latitude, longitude)
  where status = 'ACTIVE' and latitude is not null and longitude is not null;

-- 2. Index on verified NGOs with valid coordinates
create index if not exists idx_ngos_geospatial
  on public.ngos (verification_status, latitude, longitude)
  where verification_status = 'VERIFIED' and latitude is not null and longitude is not null;

-- 3. Index on active beneficiaries with coordinates (scoped by ngo_id)
create index if not exists idx_beneficiaries_geospatial
  on public.beneficiaries (ngo_id, status, latitude, longitude)
  where status = 'ACTIVE' and latitude is not null and longitude is not null;

-- 4. Index on published drives with coordinates
create index if not exists idx_drives_geospatial
  on public.drives (status, latitude, longitude, event_date)
  where status = 'PUBLISHED' and latitude is not null and longitude is not null;

-- 5. Helper RPC to calculate haversine distance in SQL
create or replace function public.calculate_haversine_distance(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
) returns double precision
language sql immutable strict
as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) *
    power(sin(radians(lon2 - lon1) / 2), 2)
  ));
$$;

comment on function public.calculate_haversine_distance is
  'Calculates great-circle distance between two coordinate pairs in kilometers using the Haversine formula.';
