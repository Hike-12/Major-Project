import React, { Suspense } from "react";
import Link from "next/link";
import { AcceptInvitationForm } from "@/features/auth/components/AcceptInvitationForm";

export const metadata = {
  title: "Accept NGO Invitation — ResourceBridge",
  description: "Accept an invitation to join a verified NGO on ResourceBridge.",
};

export default async function InviteAcceptancePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <main className="min-h-screen bg-background pb-16 pt-8 px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="mx-auto max-w-xl mb-8 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-foreground hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-ring rounded-sm"
          aria-label="Back to home"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded bg-foreground text-background">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12v-3a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v3" />
              <path d="M4 12v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-3" />
              <path d="M12 7v10" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
            </svg>
          </div>
          <span className="font-heading text-lg font-bold tracking-tight">
            ResourceBridge
          </span>
        </Link>

        <Link
          href="/login"
          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Have an account? <span className="text-primary font-semibold">Log in</span>
        </Link>
      </div>

      <div className="mx-auto max-w-xl">
        <Suspense
          fallback={
            <div className="rounded-md border border-border bg-card p-12 text-center text-sm text-muted-foreground">
              Loading invitation...
            </div>
          }
        >
          <AcceptInvitationForm token={token} />
        </Suspense>
      </div>
    </main>
  );
}
