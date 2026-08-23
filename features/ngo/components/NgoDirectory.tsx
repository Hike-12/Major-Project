"use client";

import React, { useState } from "react";
import {
  IconAlertCircle,
  IconBuildingCommunity,
  IconChevronRight,
  IconHeartHandshake,
  IconMail,
  IconMapPin,
  IconPhone,
  IconSearch,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useVerifiedNgos } from "@/features/ngo/hooks/useVerifiedNgos";

function DirectorySkeleton(): React.JSX.Element {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-label="Loading NGOs" aria-busy="true">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="h-56 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

export function NgoDirectory(): React.JSX.Element {
  const [search, setSearch] = useState("");
  const { data, error, isLoading, isFetching, refetch } = useVerifiedNgos(search);

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <IconHeartHandshake size={14} aria-hidden />
              VERIFIED COMMUNITY PARTNERS
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Find an NGO to volunteer with
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Browse organizations approved by ResourceBridge and discover where your time
              can make a difference.
            </p>
          </div>
          <div className="text-sm text-muted-foreground">
            {data?.total ?? 0} verified{" "}
            {data?.total === 1 ? "organization" : "organizations"}
          </div>
        </div>

        <label className="relative mt-6 block max-w-xl">
          <span className="sr-only">Search verified NGOs</span>
          <IconSearch
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            size={18}
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, mission, or location"
            className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </label>
      </header>

      {isLoading ? <DirectorySkeleton /> : null}

      {error ? (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center gap-2 text-sm font-medium">
            <IconAlertCircle size={18} />
            <span>{error instanceof Error ? error.message : "Unable to load NGOs."}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="text-sm font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : null}

      {!isLoading && !error && data?.ngos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <IconBuildingCommunity
            className="mx-auto text-muted-foreground"
            size={42}
            stroke={1.5}
          />
          <h2 className="mt-4 font-heading text-lg font-bold text-foreground">
            No verified NGOs found
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search or check back as more organizations join the network.
          </p>
        </div>
      ) : null}

      {!isLoading && !error && data?.ngos.length ? (
        <div
          className={`grid gap-4 md:grid-cols-2 ${isFetching ? "opacity-60" : ""}`}
          aria-busy={isFetching}
        >
          {data.ngos.map((ngo) => (
            <article
              key={ngo.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-2xs sm:p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <IconBuildingCommunity size={23} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-heading text-lg font-bold text-foreground">
                        {ngo.name}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <IconShieldCheck size={14} /> Verified NGO
                      </span>
                    </div>
                  </div>
                  <IconChevronRight
                    className="shrink-0 text-muted-foreground"
                    size={20}
                  />
                </div>
                <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {ngo.description ||
                    "This organization has not added a mission description yet."}
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                {ngo.address ? (
                  <div className="flex items-start gap-2">
                    <IconMapPin size={15} className="mt-0.5 shrink-0" />
                    <span>{ngo.address}</span>
                  </div>
                ) : null}
                {ngo.email ? (
                  <div className="flex items-center gap-2">
                    <IconMail size={15} className="shrink-0" />
                    <span>{ngo.email}</span>
                  </div>
                ) : null}
                {ngo.phone ? (
                  <div className="flex items-center gap-2">
                    <IconPhone size={15} className="shrink-0" />
                    <span>{ngo.phone}</span>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
