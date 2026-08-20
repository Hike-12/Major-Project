"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconAlertCircle,
  IconLogout,
  IconBuildingCommunity,
  IconMail,
  IconRefresh,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { NgoResubmitModal } from "@/features/ngo/components/NgoResubmitModal";

export function RejectedVerificationView(): React.JSX.Element {
  const router = useRouter();
  const {
    ngo,
    isLoading,
    isVerifiedNgo,
    isPlatformAdmin,
    isPendingNgo,
    isSuspendedNgo,
    isIncompleteNgo,
    logout,
  } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);

  React.useEffect(() => {
    if (!isLoading) {
      if (isPlatformAdmin) router.replace("/admin");
      else if (isVerifiedNgo) router.replace("/ngo");
      else if (isPendingNgo) router.replace("/pending-verification");
      else if (isIncompleteNgo) router.replace("/ngo-onboarding");
    }
  }, [isLoading, isVerifiedNgo, isPlatformAdmin, isPendingNgo, isIncompleteNgo, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading status...</p>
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
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-destructive/20 bg-destructive/10 text-destructive">
                {isSuspendedNgo ? (
                  <IconAlertTriangle size={32} strokeWidth={1.75} aria-hidden />
                ) : (
                  <IconAlertCircle size={32} strokeWidth={1.75} aria-hidden />
                )}
              </div>
            </div>

            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive mb-3">
                {isSuspendedNgo ? "ORGANIZATION SUSPENDED" : "APPLICATION REJECTED"}
              </span>

              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {isSuspendedNgo
                  ? "NGO Access Suspended"
                  : "NGO Verification Not Approved"}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {isSuspendedNgo ? (
                  <>
                    Active workspace permissions for{" "}
                    <strong className="text-foreground font-medium">
                      {ngo?.name || "your NGO"}
                    </strong>{" "}
                    have been temporarily suspended by the platform administration.
                  </>
                ) : (
                  <>
                    The verification request for{" "}
                    <strong className="text-foreground font-medium">
                      {ngo?.name || "your NGO"}
                    </strong>{" "}
                    could not be approved by the platform administration at this time.
                  </>
                )}
              </p>
            </div>

            {/* Rejection Reason */}
            {ngo?.verification_rejection_reason ? (
              <div className="mt-6 rounded-md border border-destructive/20 bg-destructive/5 p-4 text-xs leading-relaxed text-foreground">
                <span className="font-heading font-semibold text-destructive block mb-1">
                  Reason provided by Platform Admin:
                </span>
                <p className="text-muted-foreground leading-relaxed">
                  {ngo.verification_rejection_reason}
                </p>
              </div>
            ) : (
              <div className="mt-6 rounded-md border border-border/80 bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                <p>
                  Access to the NGO coordination workspace is restricted to verified
                  organizations. If you would like to update your organization info and
                  submit updated verification documentation, you can resubmit below.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-3">
              {ngo?.is_admin ? (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <IconRefresh size={16} aria-hidden />
                  Edit &amp; Resubmit Verification
                </button>
              ) : null}

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="mailto:support@resourcebridge.org"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <IconMail size={16} aria-hidden />
                  Contact support
                </a>

                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-6 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {ngo ? (
        <NgoResubmitModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          isRejected={true}
          ngo={ngo}
        />
      ) : null}
    </main>
  );
}
