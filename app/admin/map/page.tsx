import React from "react";
import { GeospatialIntelligenceView } from "@/features/maps";

export const metadata = {
  title: "Platform Geospatial Oversight — ResourceBridge Admin",
  description:
    "Comprehensive platform-wide map of all verified NGOs, donation nodes, beneficiary distributions, and regional relief logistics.",
};

export default function AdminMapPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <GeospatialIntelligenceView
        contextTitle="Platform-Wide Geospatial Oversight"
        contextDescription="Monitor nationwide NGO coverage, active donation flow, aggregated beneficiary need areas, and coordinated relief distribution."
      />
    </div>
  );
}
