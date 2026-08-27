"use client";

import React from "react";
import { IconClock, IconMail, IconCopy, IconX, IconRefresh } from "@tabler/icons-react";
import { toast } from "@/lib/toast";

export interface InvitationItem {
  id: string;
  email: string;
  role: "NGO_MEMBER";
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "CANCELLED";
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string | null;
  invitedBy: string;
  inviteUrl?: string;
}

export function PendingInvitationsSection({
  invitations,
  onCancel,
  isCancelling,
  onResend,
  isResending,
}: {
  invitations: InvitationItem[];
  onCancel: (id: string) => void;
  isCancelling: boolean;
  onResend: (id: string) => void;
  isResending: boolean;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 pt-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconClock size={18} className="text-muted-foreground" />
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Pending &amp; Recent Invitations ({invitations.length})
          </h3>
        </div>
      </div>

      {invitations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
          No invitations have been sent yet. Click &quot;Invite Team Member&quot; to add
          colleagues.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="divide-y divide-border">
            {invitations.map((inv) => {
              const isPending = inv.status === "PENDING";
              const isExpired =
                inv.status === "EXPIRED" ||
                (isPending && new Date(inv.expiresAt) <= new Date());

              const isCancelled = inv.status === "CANCELLED";
              const isAccepted = inv.status === "ACCEPTED";

              return (
                <div
                  key={inv.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted/50 text-muted-foreground">
                      <IconMail size={18} />
                    </div>
                    <div>
                      <span className="font-heading text-sm font-medium text-foreground block">
                        {inv.email}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Invited by {inv.invitedBy} •{" "}
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-auto pl-12 sm:pl-0">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isAccepted
                          ? "bg-primary/10 text-primary"
                          : isPending && !isExpired
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : isCancelled
                              ? "bg-muted text-muted-foreground"
                              : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {isAccepted
                        ? "Accepted"
                        : isCancelled
                          ? "Cancelled"
                          : isExpired
                            ? "Expired"
                            : "Pending"}
                    </span>

                    {isPending && !isExpired ? (
                      <div className="flex items-center gap-1.5">
                        {inv.inviteUrl && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (inv.inviteUrl) {
                                await navigator.clipboard.writeText(inv.inviteUrl);
                                toast.success("Invitation link copied!");
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
                            title="Copy Invitation Link"
                            aria-label={`Copy invitation link for ${inv.email}`}
                          >
                            <IconCopy size={13} />
                            <span>Copy Link</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => onCancel(inv.id)}
                          className="rounded-md p-1 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Cancel Invitation"
                          aria-label={`Cancel invitation for ${inv.email}`}
                        >
                          <IconX size={16} />
                        </button>
                      </div>
                    ) : null}

                    {(isExpired || isCancelled) && (
                      <button
                        type="button"
                        disabled={isResending}
                        onClick={() => onResend(inv.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
                        title="Resend Invitation"
                        aria-label={`Resend invitation to ${inv.email}`}
                      >
                        <IconRefresh size={13} />
                        <span>Resend</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
