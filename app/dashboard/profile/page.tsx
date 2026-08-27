import React from "react";
import { ProfileAccountView } from "@/features/auth/components/ProfileAccountView";

export const metadata = {
  title: "Profile & Account — ResourceBridge",
  description: "Manage your personal profile, credentials, and organization context.",
};

export default function ProfilePage(): React.JSX.Element {
  return <ProfileAccountView />;
}
