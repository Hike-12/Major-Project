import { redirect } from "next/navigation";
import {
  getAuthContext,
  getNgoContext,
  isPlatformAdmin,
} from "@/features/auth/services/auth.service";

import { AppShell } from "@/components/shell";

export const metadata = {
  title: "Platform Admin — ResourceBridge",
  description: "Platform Administration Portal",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let auth;
  try {
    auth = await getAuthContext();
  } catch {
    redirect("/login?redirectTo=/admin");
  }

  // If not a platform admin, redirect to appropriate destination
  if (!isPlatformAdmin(auth.profile)) {
    const ngo = await getNgoContext(auth.supabase, auth.user.id);
    if (ngo) {
      if (ngo.ngo.verification_status === "VERIFIED") redirect("/ngo");
      if (ngo.ngo.verification_status === "PENDING") redirect("/pending-verification");
      if (
        ngo.ngo.verification_status === "REJECTED" ||
        ngo.ngo.verification_status === "SUSPENDED"
      ) {
        redirect("/rejected-verification");
      }
    }
    redirect("/dashboard");
  }

  return <AppShell>{children}</AppShell>;
}
