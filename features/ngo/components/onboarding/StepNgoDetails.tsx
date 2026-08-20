"use client";

import React from "react";
import { IconSearch, IconLoader, IconMapPin } from "@tabler/icons-react";

export interface LocationSuggestion {
  id: string;
  displayName: string;
  name: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface StepNgoDetailsProps {
  ngoName: string;
  setNgoName: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  contactEmail: string;
  setContactEmail: (v: string) => void;
  contactPhone: string;
  setContactPhone: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  suggestions: LocationSuggestion[];
  setSuggestions: (v: LocationSuggestion[]) => void;
  isSearchingLocation: boolean;
  showDropdown: boolean;
  setShowDropdown: (v: boolean) => void;
  selectLocation: (loc: LocationSuggestion) => void;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
}

export function StepNgoDetails({
  ngoName,
  setNgoName,
  description,
  setDescription,
  contactEmail,
  setContactEmail,
  contactPhone,
  setContactPhone,
  address,
  setAddress,
  city,
  state,
  country,
  latitude,
  longitude,
  searchQuery,
  setSearchQuery,
  suggestions,
  setSuggestions,
  isSearchingLocation,
  showDropdown,
  setShowDropdown,
  selectLocation,
  dropdownRef,
}: StepNgoDetailsProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Organization Details
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Provide public details about your NGO for verification and coordination.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="ngoName"
          className="font-heading text-sm font-medium text-foreground"
        >
          NGO / Organization name <span className="text-destructive">*</span>
        </label>
        <input
          id="ngoName"
          type="text"
          value={ngoName}
          onChange={(e) => setNgoName(e.target.value)}
          placeholder="e.g. Hope Food Relief Foundation"
          className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="description"
          className="font-heading text-sm font-medium text-foreground"
        >
          Mission &amp; Description <span className="text-destructive">*</span>
        </label>
        <textarea
          id="description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Briefly describe your NGO's primary relief mission, community focus, and operational scope..."
          className="w-full rounded-md border border-border bg-card p-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring resize-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="contactEmail"
            className="font-heading text-sm font-medium text-foreground"
          >
            Official Contact Email <span className="text-destructive">*</span>
          </label>
          <input
            id="contactEmail"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="contact@organization.org"
            className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="contactPhone"
            className="font-heading text-sm font-medium text-foreground"
          >
            Contact Phone Number <span className="text-destructive">*</span>
          </label>
          <input
            id="contactPhone"
            type="tel"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>
      </div>

      {/* Location Search via OpenStreetMap */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
        <label
          htmlFor="locationSearch"
          className="font-heading text-sm font-medium text-foreground flex items-center justify-between"
        >
          <span>Search Address (OpenStreetMap)</span>
          {latitude && longitude ? (
            <span className="text-xs text-primary font-normal">
              Geo-tagged ({latitude.toFixed(2)}, {longitude.toFixed(2)})
            </span>
          ) : null}
        </label>

        <div className="relative" ref={dropdownRef}>
          <div className="relative flex items-center">
            <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
              <IconSearch size={18} aria-hidden />
            </div>
            <input
              id="locationSearch"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (val.trim().length < 3) {
                  setSuggestions([]);
                  setShowDropdown(false);
                }
              }}
              placeholder="Type city, street, or landmark..."
              className="h-11 w-full rounded-md border border-border bg-card pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
            />
            {isSearchingLocation ? (
              <div className="absolute right-3.5">
                <IconLoader size={18} className="animate-spin text-muted-foreground" />
              </div>
            ) : null}
          </div>

          {showDropdown && suggestions.length > 0 && (
            <div className="absolute z-20 mt-1 w-full rounded-md border border-border bg-card p-1 shadow-lg max-h-56 overflow-y-auto">
              {suggestions.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => selectLocation(loc)}
                  className="flex w-full items-start gap-2.5 rounded px-3 py-2 text-left text-xs hover:bg-muted text-foreground transition-colors"
                >
                  <IconMapPin size={16} className="text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-foreground font-semibold">
                      {loc.name || loc.displayName.split(",")[0]}
                    </strong>
                    <span className="text-muted-foreground leading-snug">
                      {loc.displayName}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5 mt-2">
          <label
            htmlFor="address"
            className="font-heading text-xs font-medium text-muted-foreground"
          >
            Full Street / Headquarters Address <span className="text-destructive">*</span>
          </label>
          <input
            id="address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Complete address line"
            className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">City</span>
            <span className="text-xs font-medium text-foreground bg-muted/40 p-2 rounded border border-border/60 truncate">
              {city || "—"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">State</span>
            <span className="text-xs font-medium text-foreground bg-muted/40 p-2 rounded border border-border/60 truncate">
              {state || "—"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Country</span>
            <span className="text-xs font-medium text-foreground bg-muted/40 p-2 rounded border border-border/60 truncate">
              {country || "—"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
