import type { Database } from "@/lib/database.types";

export type ResourceAllocationRow =
  Database["public"]["Tables"]["resource_allocations"]["Row"];
export type ResourceDistributionRow =
  Database["public"]["Tables"]["resource_distributions"]["Row"];
export type NgoResourceRow = Database["public"]["Tables"]["ngo_resources"]["Row"];

export interface AllocateResourceInput {
  resourceId: string;
  beneficiaryId: string;
  quantity: number;
  notes?: string | null;
  overrideDuplicate?: boolean;
}

export interface AllocationResult {
  allocation_id: string;
  distribution_id: string;
  resource_id: string;
  donation_id: string;
  beneficiary_id: string;
  beneficiary_name: string;
  ngo_id: string;
  category: string;
  quantity: number;
  unit: string;
  total_quantity: number;
  allocated_quantity: number;
  remaining_quantity: number;
  status: string;
  distributed_at: string;
  notes: string | null;
}

export interface RecentAssistanceRecord {
  id: string;
  category: string;
  quantity: number;
  unit: string;
  distributed_at: string;
  ngo_name: string;
  is_own_ngo: boolean;
}

export interface AssistanceCheckResult {
  has_recent_assistance: boolean;
  count: number;
  records: RecentAssistanceRecord[];
}

export interface BeneficiaryAssistanceHistoryItem {
  id: string;
  category: string;
  quantity: number;
  unit: string;
  distributed_at: string;
  ngo_name: string;
  is_own_ngo: boolean;
  resource_title: string;
  distributed_by_name: string;
  notes: string | null;
}

export interface ResourceDistributionItem {
  id: string;
  allocation_id: string;
  quantity: number;
  unit: string;
  status: string;
  distributed_at: string;
  notes: string | null;
  beneficiary: {
    id: string;
    full_name: string;
    phone: string | null;
  } | null;
  distributed_by_profile: {
    id: string;
    full_name: string;
  } | null;
}
