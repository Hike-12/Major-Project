// Public client-safe exports (types, schemas, hooks, components)
export * from "./types/map.types";
export * from "./schemas/map.schema";
export * from "./hooks/useMapData";
export * from "./utils/geo.utils";
export * from "./utils/marker.utils";
export * from "./components/MapContainer";
export * from "./components/MapFilterToolbar";
export * from "./components/MapLegend";
export * from "./components/MapSynchronizedList";
export * from "./components/MapEntityPopup";
export * from "./components/GeospatialIntelligenceView";

// NOTE: map.service.ts is server-only. Import it directly in API routes and server components.
