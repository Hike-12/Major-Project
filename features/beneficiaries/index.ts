// Public client-safe exports (UI components and types)
export * from "./components/BeneficiaryListView";
export * from "./components/RegisterBeneficiaryModal";
export * from "./components/BeneficiaryDetailModal";
export * from "./components/BeneficiaryAssistanceHistorySection";
export * from "./components/EditBeneficiaryModal";
export * from "./types/beneficiary-urgency.types";

// NOTE: beneficiary.service.ts and beneficiary-urgency.service.ts use server-only admin client.
// Import them ONLY from server-side code (API routes, server components).
// Do NOT re-export the services here as this barrel is consumed by client components.
