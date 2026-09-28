import React from "react";
import { GeospatialIntelligenceView } from "@/features/maps";

export const metadata = {
  title: "Explore Community Map — ResourceBridge",
  description:
    "Discover nearby verified NGOs, upcoming relief drives, and community donation events.",
};

export default function DashboardMapPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <GeospatialIntelligenceView
        contextTitle="Community Resource Map"
        contextDescription="Explore verified NGOs, nearby aid opportunities, and active relief activities across your area."
      />
    </div>
  );
}
