// Public client-safe exports (types, schemas, UI components)
export * from "./types/allocation.types";
export * from "./schemas/allocation.schema";
export * from "./components/AllocateResourceModal";
export * from "./components/BeneficiaryUrgencyCard";
export * from "./components/ResourceDistributionHistoryModal";

// NOTE: allocation.service.ts uses server-only admin client.
// Import it ONLY from server-side code (API routes, server components).
// Do NOT re-export the service here as this barrel is consumed by client components.
