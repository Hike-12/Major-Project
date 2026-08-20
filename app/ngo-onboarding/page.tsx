"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  IconBuildingCommunity,
  IconLogout,
  IconSparkles,
} from "@tabler/icons-react";
import { useAuth } from "@/lib/auth/use-auth";

export default function NgoOnboardingPlaceholderPage(): React.JSX.Element {
  const router = useRouter();
  const {
    isLoading,
    isVerifiedNgo,
    isPlatformAdmin,
    isPendingNgo,
    isRejectedNgo,
    logout,
  } = useAuth();

  React.useEffect(() => {
    if (!isLoading) {
      if (isPlatformAdmin) router.replace("/admin");
      else if (isVerifiedNgo) router.replace("/ngo");
      else if (isPendingNgo) router.replace("/pending-verification");
      else if (isRejectedNgo) router.replace("/rejected-verification");
    }
  }, [isLoading, isVerifiedNgo, isPlatformAdmin, isPendingNgo, isRejectedNgo, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading onboarding...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-background">
      {/* Top Bar */}
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
              <IconBuildingCommunity size={18} aria-hidden />
            </div>
            <span className="font-heading text-base font-bold tracking-tight text-foreground">
              ResourceBridge
            </span>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
          >
            <IconLogout size={14} aria-hidden />
            Log out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <div className="rounded-md border border-border bg-card p-6 sm:p-10 shadow-sm text-center">
            
            <div className="flex justify-center mb-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                <IconSparkles size={32} strokeWidth={1.75} aria-hidden />
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary mb-3">
              NGO ONBOARDING
            </span>

            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Complete Your NGO Registration
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Your user account has been created. The next step is to register your organization details and submit verification documents.
            </p>

            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <IconLogout size={16} aria-hidden />
                Log out
              </button>
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}
