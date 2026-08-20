import React from "react";
import { RejectedVerificationView } from "@/features/ngo/components/RejectedVerificationView";

export const metadata = {
  title: "Verification Status — ResourceBridge",
  description: "NGO registration decision and resubmission portal.",
};

export default function RejectedVerificationPage(): React.JSX.Element {
  return <RejectedVerificationView />;
}
