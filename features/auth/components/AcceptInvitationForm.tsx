"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  IconBuildingCommunity,
  IconCheck,
  IconAlertCircle,
  IconLoader,
  IconUser,
  IconMail,
  IconLogout,
  IconArrowRight,
  IconEye,
  IconEyeOff,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";

interface InvitationData {
  id: string;
  email: string;
  role: "NGO_MEMBER";
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "CANCELLED";
  expiresAt: string;
  isExpired: boolean;
  isAccepted: boolean;
  isCancelled: boolean;
  isExistingUser: boolean;
  ngo: {
    id: string;
    name: string;
    description: string | null;
  };
}

export function AcceptInvitationForm({ token }: { token: string }): React.JSX.Element {
  const router = useRouter();
  const { user: authUser, logout, refetch: refetchAuth } = useAuth();

  const [invitation, setInvitation] = useState<InvitationData | null>(null);
  const [isLoadingInvite, setIsLoadingInvite] = useState(true);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // New user registration fields
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Fetch invitation metadata
  useEffect(() => {
    async function loadInvitation() {
      setIsLoadingInvite(true);
      setInviteError(null);
      try {
        const res = await fetch(`/api/invitations/${token}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error?.message || "Invalid or expired invitation token.");
        }
        setInvitation(json.data);
      } catch (err) {
        setInviteError(err instanceof Error ? err.message : "Failed to load invitation.");
      } finally {
        setIsLoadingInvite(false);
      }
    }

    loadInvitation();
  }, [token]);

  // Handle acceptance for an already signed-in user
  const handleExistingAuthAccept = async () => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch(`/api/invitations/${token}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to accept invitation.");
      }

      await refetchAuth();
      toast.success(`You have successfully joined ${invitation?.ngo.name}!`);
      router.push("/ngo");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to accept invitation.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle registration & acceptance for a new user
  const handleNewUserRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim()) {
      setFormError("Full name is required.");
      return;
    }
    if (password.length < 8) {
      setFormError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/invitations/${token}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          password,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Registration failed.");
      }

      // Log in with the newly established credentials
      if (invitation?.email) {
        const supabase = createClient();
        await supabase.auth.signInWithPassword({
          email: invitation.email,
          password,
        });
      }

      await refetchAuth();
      toast.success(`Welcome! You are now a member of ${invitation?.ngo.name}.`);
      router.push("/ngo");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create account.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Loading State
  if (isLoadingInvite) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 shadow-sm text-center">
        <IconLoader size={32} className="animate-spin text-primary mx-auto mb-3" />
        <h2 className="font-heading text-lg font-semibold text-foreground">
          Validating Invitation...
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Checking token security and organization credentials.
        </p>
      </div>
    );
  }

  // 2. Token Error / Invalid State
  if (inviteError || !invitation) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-card p-8 shadow-sm text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mx-auto mb-4">
          <IconAlertCircle size={24} />
        </div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Invalid Invitation
        </h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
          {inviteError || "This invitation link is invalid or no longer exists."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Log In
          </Link>
        </div>
      </div>
    );
  }

  // 3. Expired / Cancelled / Already Accepted States
  if (invitation.isExpired || invitation.status === "EXPIRED") {
    return (
      <div className="rounded-xl border border-border bg-card p-8 shadow-sm text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto mb-4">
          <IconAlertCircle size={24} />
        </div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Invitation Expired
        </h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
          This invitation to join <strong>{invitation.ngo.name}</strong> has expired.
          Please contact your organization&apos;s administrator to request a new
          invitation.
        </p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Return to Log In
          </Link>
        </div>
      </div>
    );
  }

  if (invitation.isCancelled) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 shadow-sm text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mx-auto mb-4">
          <IconAlertCircle size={24} />
        </div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Invitation Cancelled
        </h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
          This invitation was cancelled by <strong>{invitation.ngo.name}</strong>.
        </p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            Back to Log In
          </Link>
        </div>
      </div>
    );
  }

  if (invitation.isAccepted) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 shadow-sm text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-4">
          <IconCheck size={24} />
        </div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Invitation Already Accepted
        </h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
          This invitation to join <strong>{invitation.ngo.name}</strong> has already been
          claimed.
        </p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Log In to Workspace
          </Link>
        </div>
      </div>
    );
  }

  // 4. Active Pending State Flow
  const isUserSignedIn = Boolean(authUser);
  const isEmailMatching =
    authUser?.email && authUser.email.toLowerCase() === invitation.email.toLowerCase();

  return (
    <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm">
      {/* Organization Banner */}
      <div className="flex items-start gap-4 border-b border-border/80 pb-6 mb-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <IconBuildingCommunity size={26} aria-hidden />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            You&apos;re Invited To Join
          </span>
          <h1 className="font-heading text-2xl font-bold text-foreground mt-0.5">
            {invitation.ngo.name}
          </h1>
          {invitation.ngo.description ? (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
              {invitation.ngo.description}
            </p>
          ) : null}
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive mb-6"
        >
          <IconAlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      ) : null}

      {/* Case A: User is already signed in */}
      {isUserSignedIn ? (
        isEmailMatching ? (
          <div className="flex flex-col gap-5">
            <div className="rounded-md border border-border/80 bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-xs">
                  <IconUser size={16} className="text-primary" />
                  <span className="text-muted-foreground">Signed in as:</span>
                  <strong className="text-foreground font-semibold">
                    {authUser?.email}
                  </strong>
                </div>
                <span className="text-[11px] font-semibold text-primary uppercase">
                  Matching Account ✓
                </span>
              </div>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">
              Click below to accept this invitation. You will immediately be added as an{" "}
              <strong>NGO Member</strong> with full access to {invitation.ngo.name}&apos;s
              workspace.
            </p>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleExistingAuthAccept}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <IconLoader size={18} className="animate-spin" />
                  <span>Joining Organization...</span>
                </>
              ) : (
                <>
                  <IconCheck size={18} />
                  <span>Accept Invitation &amp; Join {invitation.ngo.name}</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
              <IconAlertCircle size={18} className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Mismatched Account</p>
                <p className="leading-relaxed">
                  You are currently signed in as <strong>{authUser?.email}</strong>, but
                  this invitation was sent to <strong>{invitation.email}</strong>.
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Please log out and sign in or create an account with the invited email
              address (<strong>{invitation.email}</strong>) to accept this membership.
            </p>

            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
            >
              <IconLogout size={16} />
              <span>Log out of current account</span>
            </button>
          </div>
        )
      ) : /* Case B: User is NOT signed in */
      invitation.isExistingUser ? (
        <div className="flex flex-col gap-5">
          <div className="rounded-md border border-border/80 bg-muted/30 p-4">
            <div className="flex items-center gap-2.5 text-xs text-foreground">
              <IconMail size={16} className="text-primary" />
              <span>
                An account with <strong>{invitation.email}</strong> already exists on
                ResourceBridge.
              </span>
            </div>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            Please log in with your credentials to accept this invitation and connect your
            account to <strong>{invitation.ngo.name}</strong>.
          </p>

          <Link
            href={`/login?redirectTo=/invite/${token}`}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-2 focus-visible:outline-ring shadow-sm"
          >
            <span>Log In to Accept Invitation</span>
            <IconArrowRight size={18} />
          </Link>
        </div>
      ) : (
        /* Case C: New user registration */
        <form onSubmit={handleNewUserRegister} className="flex flex-col gap-4">
          <div className="rounded-md border border-border/80 bg-muted/30 p-3 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              Create your team member account
            </span>
            <p className="mt-0.5">
              Your email is verified and locked to <strong>{invitation.email}</strong>.
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-heading text-xs font-medium text-muted-foreground">
              Invited Email
            </label>
            <input
              type="email"
              value={invitation.email}
              disabled
              className="h-10 w-full rounded-md border border-border bg-muted/50 px-3 text-sm text-muted-foreground cursor-not-allowed"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="fullName"
              className="font-heading text-xs font-medium text-foreground"
            >
              Your Full Name <span className="text-destructive">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Maya Patel"
              autoComplete="name"
              required
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="password"
                className="font-heading text-xs font-medium text-foreground"
              >
                Password <span className="text-destructive">*</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  autoComplete="new-password"
                  required
                  className="h-10 w-full rounded-md border border-border bg-card pl-3 pr-9 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="confirmPassword"
                className="font-heading text-xs font-medium text-foreground"
              >
                Confirm Password <span className="text-destructive">*</span>
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                autoComplete="new-password"
                required
                className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 shadow-sm"
          >
            {isSubmitting ? (
              <>
                <IconLoader size={18} className="animate-spin" />
                <span>Creating Account &amp; Joining...</span>
              </>
            ) : (
              <>
                <IconCheck size={18} />
                <span>Create Account &amp; Join {invitation.ngo.name}</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
