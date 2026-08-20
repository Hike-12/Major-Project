"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconClock,
  IconRefresh,
  IconLogout,
  IconAlertCircle,
  IconBuildingCommunity,
  IconEdit,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { toast } from "@/lib/toast";
import { NgoResubmitModal } from "@/features/ngo/components/NgoResubmitModal";

export function PendingVerificationView(): React.JSX.Element {
  const router = useRouter();
  const {
    ngo,
    isLoading,
    isVerifiedNgo,
    isPlatformAdmin,
    isRejectedNgo,
    isSuspendedNgo,
    isIncompleteNgo,
    refetch,
    logout,
  } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);

  React.useEffect(() => {
    if (!isLoading) {
      if (isPlatformAdmin) router.replace("/admin");
      else if (isVerifiedNgo) router.replace("/ngo");
      else if (isRejectedNgo || isSuspendedNgo) router.replace("/rejected-verification");
      else if (isIncompleteNgo) router.replace("/ngo-onboarding");
    }
  }, [
    isLoading,
    isVerifiedNgo,
    isPlatformAdmin,
    isRejectedNgo,
    isSuspendedNgo,
    isIncompleteNgo,
    router,
  ]);

  const handleRefreshStatus = async () => {
    const result = await refetch();
    if (result.data?.ngo?.verification_status === "VERIFIED") {
      toast.success("Your NGO has been verified! Redirecting to workspace...");
      router.push("/ngo");
    } else {
      toast.info("Verification is still pending review.");
    }
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Checking verification status...</p>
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
          <div className="rounded-md border border-border bg-card p-6 sm:p-10 shadow-sm">
            {/* Status Icon */}
            <div className="flex justify-center mb-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                <IconClock size={32} strokeWidth={1.75} aria-hidden />
              </div>
            </div>

            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary mb-3">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                VERIFICATION PENDING
              </span>

              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                NGO Verification in Progress
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Your account is active and registered under{" "}
                <strong className="text-foreground font-medium">
                  {ngo?.name || "your NGO"}
                </strong>
                . Platform Admins are currently reviewing your organization&apos;s details
                and documentation.
              </p>
            </div>

            {/* Explanatory Box */}
            <div className="mt-6 rounded-md border border-border/80 bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground flex flex-col gap-2.5">
              <div className="flex items-start gap-2 text-foreground font-medium">
                <IconAlertCircle
                  size={16}
                  className="text-primary shrink-0 mt-0.5"
                  aria-hidden
                />
                <span>What happens next?</span>
              </div>
              <ul className="list-disc list-inside space-y-1.5 pl-1">
                <li>You cannot access the core NGO coordination tools until verified.</li>
                <li>
                  Once approved, you will have immediate full access to live food
                  inventory and dispatch rosters.
                </li>
                <li>
                  Verifications are usually processed within 24 to 48 business hours.
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleRefreshStatus}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <IconRefresh size={16} aria-hidden />
                  Check status
                </button>

                {ngo?.is_admin ? (
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <IconEdit size={16} aria-hidden />
                    Edit Details
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Log out of account
              </button>
            </div>
          </div>
        </div>
      </div>

      {ngo ? (
        <NgoResubmitModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          isRejected={false}
          ngo={ngo}
        />
      ) : null}
    </main>
  );
}
