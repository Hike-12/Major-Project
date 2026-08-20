import { redirect } from "next/navigation";
import {
  getAuthContext,
  getNgoContext,
  isPlatformAdmin,
  isNgoUser,
  isNgoVerified,
} from "@/lib/services/auth.service";

export const metadata = {
  title: "NGO Workspace — ResourceBridge",
  description: "NGO Resource Coordination Workspace",
};

export default async function NgoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  // If NGO user, check NGO membership and verification state
  if (isNgoUser(auth.profile)) {
    const ngo = await getNgoContext(auth.supabase, auth.user.id);
    
    // Incomplete onboarding
    if (!ngo) {
      redirect("/ngo-onboarding");
    }

    // Pending verification
    if (ngo.ngo.verification_status === "PENDING") {
      redirect("/pending-verification");
    }

    // Rejected verification
    if (ngo.ngo.verification_status === "REJECTED") {
      redirect("/rejected-verification");
    }

    // Verified NGO
    if (isNgoVerified(ngo.ngo)) {
      return <>{children}</>;
    }
  }

  redirect("/login");
}
