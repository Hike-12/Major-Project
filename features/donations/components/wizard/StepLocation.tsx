"use client";

import React, { useEffect, useState } from "react";
import { IconCurrentLocation, IconMapPin, IconSearch } from "@tabler/icons-react";
import type { DonationDraft, LocationResult } from "../../types/donation-wizard.types";

interface StepLocationProps {
  draft: DonationDraft;
  update: <K extends keyof DonationDraft>(key: K, value: DonationDraft[K]) => void;
}

export function StepLocation({ draft, update }: StepLocationProps): React.JSX.Element {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [locFeedback, setLocFeedback] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/locations/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((payload: { data?: LocationResult[] }) => setResults(payload.data || []))
        .catch(() => setResults([]));
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const handleSearchChange = (val: string): void => {
    setSearch(val);
    if (val.trim().length < 2) {
      setResults([]);
    }
  };

  const selectLocation = (result: LocationResult): void => {
    update("address", result.displayName);
    update("latitude", result.latitude);
    update("longitude", result.longitude);
    setSearch("");
    setResults([]);
    setLocFeedback("Location coordinates confirmed.");
  };

  const useCurrentLocation = (): void => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        update("address", "Current Device Location");
        update("latitude", position.coords.latitude);
        update("longitude", position.coords.longitude);
        setLocFeedback("Current GPS location applied.");
      },
      () => {
        setLocFeedback("Location access was unavailable. Please search for an address.");
      },
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">
          Step 4: Pickup Location
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Verified NGOs within a 10 km radius will be notified for pickup coordination.
        </p>
      </div>

      <div className="space-y-4">
        <label className="block space-y-1.5 text-sm font-medium text-foreground">
          <span>Search Address / Landmark</span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <IconSearch
                className="absolute left-3 top-3 text-muted-foreground"
                size={17}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search area, street, landmark, or pincode..."
                className="h-10 w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              {results.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-border bg-card shadow-lg">
                  {results.map((result) => (
                    <button
                      type="button"
                      key={result.id}
                      onClick={() => selectLocation(result)}
                      className="block w-full px-3 py-2.5 text-left text-xs hover:bg-muted"
                    >
                      {result.displayName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={useCurrentLocation}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border px-4 text-xs font-semibold hover:bg-muted"
            >
              <IconCurrentLocation size={16} />
              Use Current Location
            </button>
          </div>
        </label>

        <label className="block space-y-1.5 text-sm font-medium text-foreground">
          <span>Confirmed Address Details *</span>
          <input
            type="text"
            required
            value={draft.address}
            onChange={(e) => update("address", e.target.value)}
            placeholder="Complete address (Building, Street, Area, City, PIN)"
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        {draft.latitude !== null && draft.longitude !== null ? (
          <div className="flex items-center gap-2 rounded-md bg-primary/10 p-3 text-xs text-primary">
            <IconMapPin size={16} className="shrink-0" />
            <span>
              GPS Coordinates: {draft.latitude.toFixed(4)}, {draft.longitude.toFixed(4)}
            </span>
          </div>
        ) : null}

        {locFeedback ? (
          <p className="text-xs text-muted-foreground">{locFeedback}</p>
        ) : null}
      </div>
    </div>
  );
}
