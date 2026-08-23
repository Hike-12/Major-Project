import { redirect } from "next/navigation";
import { getAuthContext } from "@/features/auth/services/auth.service";
import { AppShell } from "@/components/shell";

export default async function DrivesLayout({ children }: { children: React.ReactNode }) {
  try {
    await getAuthContext();
  } catch {
    redirect("/login?redirectTo=/drives");
  }
  return <AppShell>{children}</AppShell>;
}
