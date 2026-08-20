"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type {
  AdminNgoItem,
  NgoVerificationStatus,
} from "@/features/admin/services/admin-ngo.service";

interface AdminNgosResponse {
  ngos: AdminNgoItem[];
  total: number;
  counts: {
    all: number;
    pending: number;
    verified: number;
    rejected: number;
    suspended: number;
  };
}

export function useAdminNgos(
  status: NgoVerificationStatus | "ALL" = "PENDING",
  search = "",
) {
  const queryClient = useQueryClient();

  const query = useQuery<AdminNgosResponse>({
    queryKey: ["admin", "ngos", { status, search }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status !== "ALL") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/admin/ngos?${params.toString()}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || "Failed to load NGO list.");
      }
      const json = await res.json();
      return json.data;
    },
    staleTime: 10 * 1000,
  });

  const verifyMutation = useMutation({
    mutationFn: async ({
      ngoId,
      status: nextStatus,
      reason,
    }: {
      ngoId: string;
      status: NgoVerificationStatus;
      reason?: string | null;
    }) => {
      const res = await fetch(`/api/admin/ngos/${ngoId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, reason }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to update verification status.");
      }
      return json.data;
    },
    onSuccess: (updated) => {
      const statusLabels: Record<string, string> = {
        VERIFIED: "verified and approved",
        REJECTED: "rejected",
        SUSPENDED: "suspended",
        PENDING: "moved to pending",
      };
      toast.success(
        `NGO "${updated.name}" has been ${statusLabels[updated.verification_status] || "updated"}.`,
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "ngos"] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  return {
    ...query,
    ngos: query.data?.ngos || [],
    counts: query.data?.counts || {
      all: 0,
      pending: 0,
      verified: 0,
      rejected: 0,
      suspended: 0,
    },
    verifyMutation,
  };
}
