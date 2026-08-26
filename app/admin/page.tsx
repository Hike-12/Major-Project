import React from "react";
import { AdminDashboard } from "@/features/admin/components/AdminDashboard";

export const metadata = {
  title: "Platform Admin Workspace — ResourceBridge",
  description: "Administrative console for NGO verification and governance.",
};

export default function AdminPage(): React.JSX.Element {
  return <AdminDashboard />;
}
