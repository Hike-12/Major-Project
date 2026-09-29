import React, { Suspense } from "react";
import { AdminDashboard } from "@/features/admin/components/AdminDashboard";

export const metadata = {
  title: "Platform Admin Workspace — ResourceBridge",
  description: "Administrative console for NGO verification and governance.",
};

export default function AdminPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-6 animate-pulse">
          <div className="h-8 w-1/3 rounded-md bg-muted" />
          <div className="h-32 rounded-xl bg-muted" />
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}
