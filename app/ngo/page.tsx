import React from "react";
import { NgoWorkspaceDashboard } from "@/features/ngo/components/NgoWorkspaceDashboard";

export const metadata = {
  title: "NGO Workspace — ResourceBridge",
  description:
    "Manage beneficiaries and organization members for food relief coordination.",
};

export default function NgoPage(): React.JSX.Element {
  return <NgoWorkspaceDashboard />;
}
