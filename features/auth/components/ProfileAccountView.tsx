"use client";

import React, { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";
import {
  IconUser,
  IconMail,
  IconLock,
  IconShield,
  IconBuildingCommunity,
  IconCheck,
  IconLoader,
  IconLogout,
  IconEye,
  IconEyeOff,
  IconAlertCircle,
} from "@tabler/icons-react";
import Link from "next/link";

interface PersonalDetailsCardProps {
  initialFullName: string;
  email?: string;
}

function PersonalDetailsCard({
  initialFullName,
  email,
}: PersonalDetailsCardProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(initialFullName);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const handleUpdateName = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed || trimmed.length < 2) {
      toast.error("Full name must be at least 2 characters.");
      return;
    }

    setIsSaving(true);
    setIsSaved(false);

    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: trimmed }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to update profile.");
      }

      setIsSaved(true);
      toast.success("Profile name updated successfully!");
      void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setTimeout(() => setIsSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
            <IconUser size={18} />
          </div>
          <div>
            <h2 className="font-heading text-sm font-bold text-foreground">
              Personal Information
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Update your public display name on ResourceBridge.
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdateName} className="space-y-4">
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Full Name *</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Alex Morgan"
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Email Address</span>
            <input
              type="email"
              disabled
              value={email || ""}
              className="h-10 w-full rounded-md border border-border bg-muted/50 px-3 text-xs text-muted-foreground cursor-not-allowed"
            />
            <span className="block text-[11px] text-muted-foreground">
              Verified Supabase Auth email address.
            </span>
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <IconLoader size={14} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : isSaved ? (
              <>
                <IconCheck size={14} />
                <span>Saved!</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function PasswordChangeCard(): React.JSX.Element {
  const supabase = createClient();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleUpdatePassword = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setIsUpdating(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw error;
      }

      toast.success("Password updated successfully!");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update password.";
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/10 text-amber-600">
            <IconLock size={18} />
          </div>
          <div>
            <h2 className="font-heading text-sm font-bold text-foreground">
              Security &amp; Password
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Change your account login credentials securely.
            </p>
          </div>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="mb-3.5 flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-2.5 text-xs text-destructive"
          >
            <IconAlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="space-y-3.5">
          <label className="block space-y-1 text-xs font-semibold text-foreground">
            <span>New Password</span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="h-10 w-full rounded-md border border-border bg-background pl-3 pr-9 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </label>

          <label className="block space-y-1 text-xs font-semibold text-foreground">
            <span>Confirm New Password</span>
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <button
            type="submit"
            disabled={isUpdating || !newPassword}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            {isUpdating ? (
              <>
                <IconLoader size={14} className="animate-spin" />
                <span>Updating...</span>
              </>
            ) : (
              <span>Update Password</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ProfileAccountView(): React.JSX.Element {
  const { profile, user, ngo, isNgoUser, isPlatformAdmin, logout } = useAuth();

  const initials = (profile?.full_name || user?.email || "U")
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const roleLabel = isPlatformAdmin
    ? "Platform Admin"
    : isNgoUser
      ? `${ngo?.role === "NGO_ADMIN" ? "NGO Admin" : "NGO Member"} (${ngo?.name})`
      : "Community Member";

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Profile Header Banner */}
      <div className="rounded-xl border border-border bg-card p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold font-heading text-xl shadow-inner">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground truncate">
                {profile?.full_name || "Community Member"}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <IconShield size={13} />
                <span>{roleLabel}</span>
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5">
              <IconMail size={14} />
              <span>{user?.email}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-colors self-start sm:self-auto"
          >
            <IconLogout size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Personal Details Form with Key for auto-reset */}
        <PersonalDetailsCard
          key={profile?.full_name || "empty"}
          initialFullName={profile?.full_name || ""}
          email={user?.email}
        />

        {/* Security & Password Form */}
        <PasswordChangeCard />

        {/* Organization Affiliation Card */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs md:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-purple-500/10 text-purple-600">
              <IconBuildingCommunity size={18} />
            </div>
            <div>
              <h2 className="font-heading text-sm font-bold text-foreground">
                Organization &amp; Affiliation
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Your organizational membership context across the platform.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/20 p-4">
            {ngo ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold text-foreground">
                      {ngo.name}
                    </span>
                    <span className="rounded-sm bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 uppercase">
                      {ngo.role === "NGO_ADMIN" ? "Admin" : "Member"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Status:{" "}
                    <strong className="text-foreground">{ngo.verification_status}</strong>
                  </p>
                </div>
                <Link
                  href="/ngo"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors self-start sm:self-auto"
                >
                  <span>Open NGO Workspace</span>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-heading text-sm font-semibold text-foreground">
                    Community Member
                  </span>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    You can participate in volunteer drives and donate items across all
                    verified NGOs.
                  </p>
                </div>
                <Link
                  href="/drives"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border px-4 text-xs font-semibold text-foreground hover:bg-muted transition-colors self-start sm:self-auto"
                >
                  <span>Explore Drives</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
