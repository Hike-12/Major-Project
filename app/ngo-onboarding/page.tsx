import { Suspense } from "react";
import Link from "next/link";
import { NgoOnboardingWizard } from "@/features/ngo/components/NgoOnboardingWizard";

export const metadata = {
  title: "NGO Registration & Onboarding — ResourceBridge",
  description:
    "Register your organization on ResourceBridge for food relief coordination.",
};

export default function NgoOnboardingPage(): React.JSX.Element {
  return (
    <main className="min-h-screen bg-background pb-16 pt-8 px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="mx-auto max-w-2xl mb-8 flex items-center justify-between">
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
          Already registered? <span className="text-primary font-semibold">Log in</span>
        </Link>
      </div>

      <div className="mx-auto max-w-2xl text-center mb-8">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Register Your NGO
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Join the centralized network to coordinate food relief and manage resources
          transparently.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
            Loading onboarding wizard...
          </div>
        }
      >
        <NgoOnboardingWizard />
      </Suspense>
    </main>
  );
}
