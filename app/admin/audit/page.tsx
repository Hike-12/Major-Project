import React from "react";
import { AdminAuditDashboard } from "@/features/admin/components/AdminAuditDashboard";

export const metadata = {
  title: "Platform Audit Logs — ResourceBridge Admin",
  description:
    "Inspect immutable platform operations, security events, and entity lifecycle changes.",
};

export default function AdminAuditPage(): React.JSX.Element {
  return <AdminAuditDashboard />;
}
