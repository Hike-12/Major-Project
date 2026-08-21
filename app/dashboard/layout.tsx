import { redirect } from "next/navigation";
import { getAuthContext } from "@/features/auth/services/auth.service";
import { AppShell } from "@/components/shell";

export const metadata = {
  title: "Dashboard — ResourceBridge",
  description: "Personal ResourceBridge Community Dashboard",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await getAuthContext();
  } catch {
    redirect("/login?redirectTo=/dashboard");
  }

  return <AppShell>{children}</AppShell>;
}
