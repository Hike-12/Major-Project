"use client";

import React from "react";
import {
  IconGift,
  IconBuildingCommunity,
  IconUsers,
  IconTruckDelivery,
  IconWorld,
  IconCheck,
  IconHome2,
} from "@tabler/icons-react";
import type { MapEntityType } from "../types/map.types";

interface MapLegendProps {
  selectedLayers: MapEntityType[];
  onToggleLayer: (layer: MapEntityType) => void;
  counts?: {
    donations?: number;
    ngos?: number;
    beneficiaries?: number;
    distributions?: number;
    drives?: number;
    slums?: number;
  };
  allowedLayers?: MapEntityType[];
}

const LAYERS: {
  id: MapEntityType;
  label: string;
  color: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    id: "DONATION",
    label: "Donations",
    color: "bg-emerald-500",
    icon: IconGift,
  },
  {
    id: "NGO",
    label: "Verified NGOs",
    color: "bg-blue-500",
    icon: IconBuildingCommunity,
  },
  {
    id: "BENEFICIARY",
    label: "Beneficiary Need",
    color: "bg-amber-500",
    icon: IconUsers,
  },
  {
    id: "DISTRIBUTION",
    label: "Distributions",
    color: "bg-purple-500",
    icon: IconTruckDelivery,
  },
  {
    id: "DRIVE",
    label: "Relief Drives",
    color: "bg-teal-500",
    icon: IconWorld,
  },
  {
    id: "SLUM",
    label: "Slum Clusters",
    color: "bg-rose-500",
    icon: IconHome2,
  },
];

export function MapLegend({
  selectedLayers,
  onToggleLayer,
  counts = {},
  allowedLayers,
}: MapLegendProps): React.JSX.Element {
  const getCount = (layer: MapEntityType): number | undefined => {
    switch (layer) {
      case "DONATION":
        return counts.donations;
      case "NGO":
        return counts.ngos;
      case "BENEFICIARY":
        return counts.beneficiaries;
      case "DISTRIBUTION":
        return counts.distributions;
      case "DRIVE":
        return counts.drives;
      case "SLUM":
        return counts.slums;
    }
  };

  const visibleLayers = allowedLayers
    ? LAYERS.filter((layer) => allowedLayers.includes(layer.id))
    : LAYERS;

  return (
    <div className="flex flex-wrap items-center gap-1.5 p-2 bg-card/90 backdrop-blur-xs rounded-lg border border-border shadow-2xs">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
        Layers:
      </span>
      {visibleLayers.map((layer) => {
        const isActive = selectedLayers.includes(layer.id);
        const Icon = layer.icon;
        const count = getCount(layer.id);

        return (
          <button
            key={layer.id}
            type="button"
            onClick={() => onToggleLayer(layer.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              isActive
                ? "bg-muted text-foreground border border-border shadow-2xs"
                : "bg-transparent text-muted-foreground/60 hover:text-muted-foreground hover:bg-muted/40 border border-transparent"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${layer.color} ${
                !isActive ? "opacity-40" : "opacity-100"
              }`}
            />
            <Icon
              size={14}
              className={isActive ? "text-foreground" : "text-muted-foreground"}
            />
            <span>{layer.label}</span>
            {count !== undefined && count > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-background font-mono text-muted-foreground">
                {count}
              </span>
            )}
            {isActive && <IconCheck size={12} className="text-primary ml-0.5" />}
          </button>
        );
      })}
    </div>
  );
}
