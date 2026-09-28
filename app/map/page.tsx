import React from "react";
import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";
import { GeospatialIntelligenceView } from "@/features/maps";

export const metadata = {
  title: "ResourceBridge — Public Community Map",
  description:
    "Explore verified partner NGOs, community drives, and active relief hubs in your region.",
};

export default function PublicMapPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <IconArrowLeft size={16} />
          <span>Back to Home</span>
        </Link>
      </div>

      <GeospatialIntelligenceView
        contextTitle="Public Relief & Community Map"
        contextDescription="Find verified partner NGOs, open community drives, and relief hubs in your area."
      />
    </div>
  );
}
