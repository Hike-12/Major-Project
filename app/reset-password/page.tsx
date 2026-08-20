import { Suspense } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";

export const metadata = {
  title: "Set New Password — ResourceBridge",
  description: "Set a new password for your ResourceBridge account.",
};

export default function ResetPasswordPage(): React.JSX.Element {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-background">
      <div className="w-full max-w-md">
        {/* Header / Brand */}
        <div className="flex flex-col items-center text-center mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-foreground hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-ring rounded-sm mb-6"
            aria-label="Back to home"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-foreground text-background">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" fill="currentColor" />
              </svg>
            </div>
            <span className="font-heading text-lg font-bold tracking-tight">
              ResourceBridge
            </span>
          </Link>

          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Create new password
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please choose a strong password for your account.
          </p>
        </div>

        {/* Card Container */}
        <div className="rounded-md border border-border bg-card p-6 sm:p-8 shadow-sm">
          <Suspense
            fallback={
              <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
                Loading...
              </div>
            }
          >
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
