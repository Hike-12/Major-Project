-- Add geometry fields to slum_clusters

alter table public.slum_clusters
  add column if not exists geometry jsonb,
  add column if not exists geometry_source text,
  add column if not exists geometry_year text,
  add column if not exists geometry_match_status text;

comment on column public.slum_clusters.geometry is 'GeoJSON Polygon or MultiPolygon representing the slum boundary';
