"use client";

import React, { useState } from "react";
import {
  IconX,
  IconMailPlus,
  IconLoader,
  IconCheck,
  IconAlertCircle,
  IconShield,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteMemberModal({
  isOpen,
  onClose,
  onInvited,
}: InviteMemberModalProps): React.JSX.Element | null {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/ngo/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to send invitation.");
      }

      toast.success(`Invitation sent to ${trimmed}!`);
      setEmail("");
      onInvited();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send invitation.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-md border border-border bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconMailPlus size={20} aria-hidden />
            </div>
            <div>
              <h2
                id="invite-modal-title"
                className="font-heading text-lg font-bold text-foreground"
              >
                Invite Team Member
              </h2>
              <p className="text-xs text-muted-foreground">
                Add a permanent member to your NGO workspace.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Close modal"
          >
            <IconX size={18} />
          </button>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive mb-4"
          >
            <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="inviteEmail"
              className="font-heading text-xs font-medium text-foreground"
            >
              Member Email Address <span className="text-destructive">*</span>
            </label>
            <input
              id="inviteEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@organization.org"
              autoFocus
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          {/* Assigned Role Notice */}
          <div className="rounded-md border border-border/80 bg-muted/30 p-3 flex items-start gap-2 text-xs text-muted-foreground">
            <IconShield size={16} className="text-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-foreground">Role: NGO Member</span>
              <p className="mt-0.5 leading-snug">
                Invited members receive coordination access within your organization.
                Invitations are valid for 7 days.
              </p>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-10 rounded-md border border-border px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <IconLoader size={16} className="animate-spin" />
                  <span>Sending Invitation...</span>
                </>
              ) : (
                <>
                  <IconCheck size={16} />
                  <span>Send Invitation</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
