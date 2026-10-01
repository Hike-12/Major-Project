import type { MapEntityType } from "../types/map.types";

export interface MarkerColorConfig {
  bg: string;
  border: string;
  iconSvg: string;
  label: string;
}

const ICONS: Record<MapEntityType, MarkerColorConfig> = {
  DONATION: {
    bg: "#10b981", // Emerald
    border: "#059669",
    label: "Donation",
    iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 8v4"/><path d="M12 16h.01"/><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 12v9"/><path d="M19 12v7a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0 -5a4.8 8 0 0 1 4.5 5a4.8 8 0 0 1 4.5 -5a2.5 2.5 0 0 1 0 5"/></svg>`,
  },
  NGO: {
    bg: "#2563eb", // Blue
    border: "#1d4ed8",
    label: "Verified NGO",
    iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9l5 5v7h-5v-4m0 4h-5v-7l5 -5m1 1v-6a1 1 0 0 1 1 -1h10a1 1 0 0 1 1 1v17h-8"/><line x1="13" y1="5" x2="13" y2="5.01"/><line x1="17" y1="5" x2="17" y2="5.01"/><line x1="13" y1="9" x2="13" y2="9.01"/><line x1="17" y1="9" x2="17" y2="9.01"/></svg>`,
  },
  BENEFICIARY: {
    bg: "#f59e0b", // Amber
    border: "#d97706",
    label: "Beneficiary Need Area",
    iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"/><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/></svg>`,
  },
  DISTRIBUTION: {
    bg: "#8b5cf6", // Purple
    border: "#7c3aed",
    label: "Resource Distribution",
    iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M5 17h-2v-11a1 1 0 0 1 1 -1h9v12m-4 0h6m4 0h2v-6h-8m0 -5h5l3 5"/><path d="M6 10h4m-2 -2v4"/></svg>`,
  },
  DRIVE: {
    bg: "#0d9488", // Teal
    border: "#0f766e",
    label: "Relief Drive",
    iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/></svg>`,
  },
  SLUM: {
    bg: "#e11d48", // Rose
    border: "#be123c",
    label: "Slum Cluster",
    iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l-2 0l9 -9l9 9l-2 0"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"/><path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6"/></svg>`,
  },
};

/**
 * Generate HTML string for Leaflet DivIcon.
 */
export function createCustomMarkerHtml(
  entityType: MapEntityType,
  isSelected = false,
  isApproximate = false,
): string {
  const config = ICONS[entityType] || ICONS.DONATION;
  const shadowScale = isSelected ? "scale(1.15)" : "scale(1)";
  const ringStyle = isSelected ? "outline: 3px solid #3b82f6; outline-offset: 2px;" : "";

  return `
    <div class="map-marker-pin" style="transform: ${shadowScale}; ${ringStyle} width: 36px; height: 36px; border-radius: 50% 50% 50% 0; background: ${config.bg}; border: 2px solid #ffffff; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2), 0 2px 4px -2px rgba(0,0,0,0.1); cursor: pointer; position: relative;">
      <div style="transform: rotate(45deg); color: #ffffff; display: flex; align-items: center; justify-content: center;">
        ${config.iconSvg}
      </div>
      ${
        isApproximate
          ? `<span style="position: absolute; top: -4px; right: -4px; width: 14px; height: 14px; background: #ea580c; border: 1.5px solid #ffffff; border-radius: 9999px; transform: rotate(45deg); display: flex; align-items: center; justify-content: center; font-size: 9px; color: #fff; font-weight: bold;" title="Approximate Location">~</span>`
          : ""
      }
    </div>
  `;
}

/**
 * Generate HTML string for Leaflet Cluster DivIcon.
 */
export function createClusterMarkerHtml(count: number): string {
  return `
    <div class="map-marker-cluster" style="width: 40px; height: 40px; border-radius: 9999px; background: #1e293b; border: 3px solid #ffffff; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.25); cursor: pointer;">
      ${count}
    </div>
  `;
}

export function getEntityConfig(entityType: MapEntityType): MarkerColorConfig {
  return ICONS[entityType] || ICONS.DONATION;
}
