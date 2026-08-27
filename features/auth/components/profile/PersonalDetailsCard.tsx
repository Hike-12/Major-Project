"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { IconUser, IconCheck, IconLoader } from "@tabler/icons-react";
import { toast } from "@/lib/toast";

export interface PersonalDetailsCardProps {
  initialFullName: string;
  email?: string;
}

export function PersonalDetailsCard({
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
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span>Full Name *</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Alex Morgan"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </label>

          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span>Email Address</span>
            <input
              type="email"
              disabled
              value={email || ""}
              className="h-10 w-full rounded-lg border border-input bg-muted/50 px-3 text-sm text-muted-foreground cursor-not-allowed"
            />
            <span className="block text-[11px] text-muted-foreground">
              Verified Supabase Auth email address.
            </span>
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60 mt-2"
          >
            {isSaving ? (
              <>
                <IconLoader size={16} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : isSaved ? (
              <>
                <IconCheck size={16} />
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
