import React from "react";
import { PendingVerificationView } from "@/features/ngo/components/PendingVerificationView";

export const metadata = {
  title: "Verification Pending — ResourceBridge",
  description: "Your NGO registration is under review by Platform Administrators.",
};

export default function PendingVerificationPage(): React.JSX.Element {
  return <PendingVerificationView />;
}
