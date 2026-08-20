import React from "react";
import { AdminHeader } from "@/features/admin/components/AdminHeader";
import { AdminDashboard } from "@/features/admin/components/AdminDashboard";

export const metadata = {
  title: "Platform Admin Workspace — ResourceBridge",
  description: "Administrative console for NGO verification and governance.",
};

export default function AdminPage(): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AdminHeader />
      <main className="mx-auto flex max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AdminDashboard />
      </main>
    </div>
  );
}
