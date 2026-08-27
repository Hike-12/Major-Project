"use client";

import React from "react";
import {
  IconBuildingCommunity,
  IconCheck,
  IconCircleCheck,
  IconMail,
  IconMapPin,
  IconPhone,
  IconSearch,
  IconShieldCheck,
} from "@tabler/icons-react";
import type { PublicNgoItem } from "@/features/ngo/services/public-ngo.service";

export function StepNgoSelect({
  ngos,
  selectedId,
  search,
  onSearch,
  onSelect,
  isLoading,
  error,
  retry,
}: {
  ngos: PublicNgoItem[];
  selectedId: string;
  search: string;
  onSearch: (value: string) => void;
  onSelect: (ngo: PublicNgoItem) => void;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Choose an NGO to volunteer with
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a verified organization. You can review its mission and location before
          continuing.
        </p>
      </div>

      <label className="relative block">
        <span className="sr-only">Search NGOs</span>
        <IconSearch
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          size={18}
        />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search by NGO name, mission, or location"
          className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </label>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center justify-between rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          <span>Unable to load NGOs.</span>
          <button type="button" onClick={retry} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : ngos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          <IconBuildingCommunity className="mx-auto mb-3" size={36} />
          No verified NGOs match this search.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ngos.map((ngo) => (
            <article
              key={ngo.id}
              className={`flex flex-col rounded-xl border bg-card p-5 transition ${
                selectedId === ngo.id
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <IconBuildingCommunity size={21} />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-foreground">{ngo.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <IconMapPin size={13} />
                      {ngo.address || "Location not provided"}
                    </p>
                  </div>
                </div>
                {selectedId === ngo.id ? (
                  <IconCircleCheck className="text-primary" size={21} />
                ) : null}
              </div>

              <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {ngo.description || "Mission details not provided yet."}
              </p>

              <div className="mt-5 grid gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <IconShieldCheck size={15} className="shrink-0 text-emerald-600" />
                  <span className="font-semibold text-emerald-700">
                    Verified organization
                  </span>
                </div>
                {ngo.email ? (
                  <div className="flex items-center gap-2">
                    <IconMail size={15} className="shrink-0" />
                    <span className="truncate">{ngo.email}</span>
                  </div>
                ) : null}
                {ngo.phone ? (
                  <div className="flex items-center gap-2">
                    <IconPhone size={15} className="shrink-0" />
                    <span>{ngo.phone}</span>
                  </div>
                ) : null}
                {ngo.latitude !== null && ngo.longitude !== null ? (
                  <div className="flex items-center gap-2">
                    <IconMapPin size={15} className="shrink-0" />
                    <span>Mapped location available</span>
                  </div>
                ) : null}
              </div>

              <div className="mt-5 flex justify-end border-t border-border pt-4">
                {ngo.applicationStatus ? (
                  <span
                    className={`inline-flex h-9 items-center rounded-md px-3 text-xs font-semibold ${
                      ngo.applicationStatus === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {ngo.applicationStatus === "ACTIVE"
                      ? "Already connected"
                      : "Application pending"}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(ngo)}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                  >
                    {selectedId === ngo.id ? <IconCheck size={15} /> : null}
                    {selectedId === ngo.id ? "Selected" : "Apply Now"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
