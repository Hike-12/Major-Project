import { redirect } from "next/navigation";
import {
  getAuthContext,
  getNgoContext,
  isPlatformAdmin,
  isNgoVerified,
} from "@/features/auth/services/auth.service";
import { AppShell } from "@/components/shell";

export const metadata = {
  title: "NGO Workspace — ResourceBridge",
  description: "NGO Resource Coordination Workspace",
};

export default async function NgoLayout({ children }: { children: React.ReactNode }) {
  let auth;
  try {
    auth = await getAuthContext();
  } catch {
    redirect("/login?redirectTo=/ngo");
  }

  // If Platform Admin, route to /admin
  if (isPlatformAdmin(auth.profile)) {
    redirect("/admin");
  }

  const ngo = await getNgoContext(auth.supabase, auth.user.id);

  // General user without NGO membership
  if (!ngo) {
    redirect("/dashboard");
  }

  // Pending verification
  if (ngo.ngo.verification_status === "PENDING") {
    redirect("/pending-verification");
  }

  // Rejected or suspended verification
  if (
    ngo.ngo.verification_status === "REJECTED" ||
    ngo.ngo.verification_status === "SUSPENDED"
  ) {
    redirect("/rejected-verification");
  }

  // Verified NGO
  if (isNgoVerified(ngo.ngo)) {
    return <AppShell>{children}</AppShell>;
  }

  redirect("/dashboard");
}
