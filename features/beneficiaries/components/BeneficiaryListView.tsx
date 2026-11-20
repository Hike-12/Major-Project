"use client";

import React, { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  IconUserHeart,
  IconSearch,
  IconUserPlus,
  IconLoader,
  IconAlertCircle,
  IconPhone,
  IconMapPin,
  IconUsers,
  IconEye,
  IconX,
} from "@tabler/icons-react";
import { RegisterBeneficiaryModal } from "./RegisterBeneficiaryModal";
import { BeneficiaryDetailModal } from "./BeneficiaryDetailModal";
import { EditBeneficiaryModal } from "./EditBeneficiaryModal";
import type { BeneficiaryRow } from "@/features/beneficiaries/services/beneficiary.service";

interface BeneficiaryItem extends BeneficiaryRow {
  created_by_name?: string;
}

interface BeneficiariesApiResponse {
  beneficiaries: BeneficiaryItem[];
  totalCount: number;
}

export function BeneficiaryListView(): React.JSX.Element {
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<BeneficiaryItem | null>(
    null,
  );
  const [editingBeneficiary, setEditingBeneficiary] = useState<BeneficiaryItem | null>(
    null,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useQuery<BeneficiariesApiResponse>(
    {
      queryKey: ["ngo-beneficiaries", debouncedSearch, statusFilter],
      queryFn: async () => {
        const params = new URLSearchParams();
        if (debouncedSearch) params.set("q", debouncedSearch);
        if (statusFilter !== "ALL") params.set("status", statusFilter);

        const res = await fetch(`/api/ngo/beneficiaries?${params.toString()}`);
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(json.error?.message || "Failed to load beneficiaries.");
        }
        const json = await res.json();
        return json.data;
      },
    },
  );

  const beneficiaries = data?.beneficiaries || [];
  const totalCount = data?.totalCount || 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Main Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-foreground">
              Beneficiary Registry
            </h2>
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
              {totalCount} Total
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Register and manage verified community recipients for food relief allocation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsRegisterOpen(true)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-2 focus-visible:outline-ring self-start sm:self-auto shadow-sm"
        >
          <IconUserPlus size={16} aria-hidden />
          <span>Register Beneficiary</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <IconSearch size={16} />
          </div>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, phone, or location..."
            className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <IconX size={14} />
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-md border border-border/60">
            {(["ALL", "ACTIVE", "INACTIVE"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? "bg-card text-foreground shadow-sm font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {st === "ALL" ? "All" : st === "ACTIVE" ? "Active" : "Inactive"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <IconLoader size={28} className="animate-spin text-primary mb-3" />
          <p className="text-sm text-muted-foreground">
            Loading beneficiary directory...
          </p>
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <IconAlertCircle size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Unable to load beneficiaries</p>
            <p className="text-xs mt-0.5">
              {error instanceof Error ? error.message : "Error"}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-2 text-xs font-semibold underline hover:opacity-80"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : beneficiaries.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <IconUserHeart size={24} />
          </div>
          <h3 className="font-heading text-base font-bold text-foreground">
            {debouncedSearch || statusFilter !== "ALL"
              ? "No matching beneficiaries found"
              : "No beneficiaries registered yet"}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {debouncedSearch || statusFilter !== "ALL"
              ? "Try adjusting your search terms or status filter."
              : "Register individuals and families who rely on your organization for food and aid distribution."}
          </p>
          <div className="mt-5">
            {debouncedSearch || statusFilter !== "ALL" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setStatusFilter("ALL");
                }}
                className="h-9 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRegisterOpen(true)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <IconUserPlus size={15} />
                <span>Register First Beneficiary</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-card shadow-sm">
          <div className="divide-y divide-border">
            {beneficiaries.map((b) => {
              const isActive = b.status === "ACTIVE";

              return (
                <div
                  key={b.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground font-semibold">
                      <IconUserHeart
                        size={20}
                        className={isActive ? "text-primary" : "text-muted-foreground"}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBeneficiary(b)}
                          className="font-heading text-sm font-bold text-foreground hover:text-primary transition-colors text-left"
                        >
                          {b.full_name}
                        </button>
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.2 text-[10px] font-bold uppercase tracking-wider ${
                            isActive
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                        {b.phone ? (
                          <span className="flex items-center gap-1">
                            <IconPhone size={13} /> {b.phone}
                          </span>
                        ) : null}

                        {b.city || b.address ? (
                          <span className="flex items-center gap-1 truncate max-w-xs">
                            <IconMapPin size={13} /> {b.city || b.address}
                          </span>
                        ) : null}

                        <span className="flex items-center gap-1">
                          <IconUsers size={13} /> {b.household_size}{" "}
                          {b.household_size === 1 ? "person" : "people"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto pl-13 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => setSelectedBeneficiary(b)}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      <IconEye size={14} />
                      <span>View Profile</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modals */}
      <RegisterBeneficiaryModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onSuccess={(created) => {
          queryClient.invalidateQueries({ queryKey: ["ngo-beneficiaries"] });
          queryClient.invalidateQueries({ queryKey: ["ngo-active-beneficiaries"] });
          queryClient.invalidateQueries({ queryKey: ["ngo-beneficiary-count"] });
          setSelectedBeneficiary(created as BeneficiaryItem);
        }}
        onSelectExisting={(existing) => {
          setSelectedBeneficiary(existing as BeneficiaryItem);
        }}
      />

      <BeneficiaryDetailModal
        beneficiary={selectedBeneficiary}
        isOpen={Boolean(selectedBeneficiary)}
        onClose={() => setSelectedBeneficiary(null)}
        onEdit={(b) => setEditingBeneficiary(b)}
        onStatusChanged={() => {
          queryClient.invalidateQueries({ queryKey: ["ngo-beneficiaries"] });
          queryClient.invalidateQueries({ queryKey: ["ngo-active-beneficiaries"] });
          queryClient.invalidateQueries({ queryKey: ["ngo-beneficiary-count"] });
        }}
      />

      <EditBeneficiaryModal
        beneficiary={editingBeneficiary}
        isOpen={Boolean(editingBeneficiary)}
        onClose={() => setEditingBeneficiary(null)}
        onSaved={(updated) => {
          queryClient.invalidateQueries({ queryKey: ["ngo-beneficiaries"] });
          queryClient.invalidateQueries({ queryKey: ["ngo-active-beneficiaries"] });
          queryClient.invalidateQueries({ queryKey: ["ngo-beneficiary-count"] });
          setSelectedBeneficiary(updated as BeneficiaryItem);
        }}
      />
    </div>
  );
}
