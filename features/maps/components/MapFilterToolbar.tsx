"use client";

import React from "react";
import { IconSearch, IconX, IconRefresh } from "@tabler/icons-react";
import type { MapFilterState } from "../types/map.types";

interface MapFilterToolbarProps {
  filters: MapFilterState;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onRadiusChange: (radius: number | "ALL") => void;
  onSortChange: (sort: "distance" | "recent" | "title") => void;
  onReset: () => void;
}

const CATEGORIES = [
  { value: "ALL", label: "All Categories" },
  { value: "FOOD", label: "Food Relief" },
  { value: "CLOTHES", label: "Clothing" },
  { value: "MEDICINES", label: "Medicines & Health" },
  { value: "BOOKS", label: "Educational Books" },
  { value: "ELECTRONICS", label: "Electronics" },
  { value: "HOUSEHOLD_ITEMS", label: "Household Items" },
  { value: "OTHER", label: "Other Supplies" },
];

const RADIUS_OPTIONS: { value: number | "ALL"; label: string }[] = [
  { value: "ALL", label: "Any Distance" },
  { value: 5, label: "Within 5 km" },
  { value: 10, label: "Within 10 km" },
  { value: 25, label: "Within 25 km" },
  { value: 50, label: "Within 50 km" },
];

export function MapFilterToolbar({
  filters,
  onSearchChange,
  onCategoryChange,
  onRadiusChange,
  onSortChange,
  onReset,
}: MapFilterToolbarProps): React.JSX.Element {
  const isFiltered =
    filters.searchQuery.trim().length > 0 ||
    filters.categoryFilter !== "ALL" ||
    filters.radiusKm !== "ALL" ||
    filters.sortBy !== "distance";

  return (
    <div className="flex flex-wrap items-center gap-2.5 p-3 bg-card rounded-lg border border-border shadow-2xs">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[200px]">
        <IconSearch
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
        />
        <input
          type="text"
          value={filters.searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by title, organization, or city..."
          className="w-full pl-9 pr-8 py-1.5 text-xs rounded-md bg-muted/30 border border-border focus:border-primary focus:bg-background focus:outline-none transition-colors"
        />
        {filters.searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <IconX size={14} />
          </button>
        )}
      </div>

      {/* Category Dropdown */}
      <div className="relative min-w-[130px]">
        <select
          value={filters.categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="w-full text-xs py-1.5 px-3 rounded-md bg-muted/30 border border-border text-foreground focus:border-primary focus:outline-none appearance-none cursor-pointer"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {/* Radius Dropdown */}
      <div className="relative min-w-[120px]">
        <select
          value={String(filters.radiusKm)}
          onChange={(e) =>
            onRadiusChange(e.target.value === "ALL" ? "ALL" : parseFloat(e.target.value))
          }
          className="w-full text-xs py-1.5 px-3 rounded-md bg-muted/30 border border-border text-foreground focus:border-primary focus:outline-none appearance-none cursor-pointer"
        >
          {RADIUS_OPTIONS.map((opt) => (
            <option key={String(opt.value)} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Sort Dropdown */}
      <div className="relative min-w-[110px] hidden sm:block">
        <select
          value={filters.sortBy}
          onChange={(e) =>
            onSortChange(e.target.value as "distance" | "recent" | "title")
          }
          className="w-full text-xs py-1.5 px-3 rounded-md bg-muted/30 border border-border text-foreground focus:border-primary focus:outline-none appearance-none cursor-pointer"
        >
          <option value="distance">Nearest First</option>
          <option value="title">Alphabetical</option>
        </select>
      </div>

      {/* Reset Filters CTA */}
      {isFiltered && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-border/60"
          title="Reset all filters"
        >
          <IconRefresh size={13} />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
