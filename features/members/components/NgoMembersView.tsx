"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  IconUserCheck,
  IconMail,
  IconClock,
  IconMailPlus,
  IconRefresh,
  IconX,
  IconAlertCircle,
  IconLoader,
  IconShield,
  IconUser,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import { InviteMemberModal } from "@/features/members/components/InviteMemberModal";

interface MemberItem {
  userId: string;
  fullName: string;
  email: string;
  role: "NGO_ADMIN" | "NGO_MEMBER";
  createdAt: string;
}

interface InvitationItem {
  id: string;
  email: string;
  role: "NGO_MEMBER";
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "CANCELLED";
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string | null;
  invitedBy: string;
}

interface MembersApiResponse {
  ngo: { id: string; name: string };
  members: MemberItem[];
  invitations: InvitationItem[];
  isAdmin: boolean;
}

export function NgoMembersView(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery<MembersApiResponse>({
    queryKey: ["ngo-members"],
    queryFn: async () => {
      const res = await fetch("/api/ngo/members");
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || "Failed to load NGO members.");
      }
      const json = await res.json();
      return json.data;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      const res = await fetch(`/api/ngo/invitations/${invitationId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to cancel invitation.");
      }
      return json;
    },
    onSuccess: () => {
      toast.success("Invitation cancelled.");
      queryClient.invalidateQueries({ queryKey: ["ngo-members"] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const resendMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      const res = await fetch(`/api/ngo/invitations/${invitationId}/resend`, {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to resend invitation.");
      }
      return json;
    },
    onSuccess: () => {
      toast.success("Invitation resent with a fresh 7-day expiration.");
      queryClient.invalidateQueries({ queryKey: ["ngo-members"] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <IconLoader size={28} className="animate-spin text-primary mb-3" />
        <p className="text-sm text-muted-foreground">Loading organization members...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
      >
        <IconAlertCircle size={20} className="shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Unable to load members</p>
          <p className="text-xs mt-0.5">
            {error instanceof Error ? error.message : "Network error"}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-2 text-xs font-semibold underline hover:opacity-80"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const members = data?.members || [];
  const invitations = data?.invitations || [];
  const isAdmin = Boolean(data?.isAdmin);

  return (
    <div className="flex flex-col gap-8">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-6">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Team &amp; Membership
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage permanent staff and authorized coordinators for {data?.ngo.name}.
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => setIsInviteOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-2 focus-visible:outline-ring self-start sm:self-auto shadow-sm"
          >
            <IconMailPlus size={16} aria-hidden />
            <span>Invite Team Member</span>
          </button>
        ) : null}
      </div>

      {/* Active Members Section */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconUserCheck size={18} className="text-primary" />
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Active Members ({members.length})
            </h3>
          </div>
        </div>

        <div className="overflow-hidden rounded-md border border-border bg-card shadow-sm">
          <div className="divide-y divide-border">
            {members.map((m) => {
              const isNgoAdmin = m.role === "NGO_ADMIN";
              return (
                <div
                  key={m.userId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground font-semibold">
                      {isNgoAdmin ? (
                        <IconShield size={20} className="text-primary" />
                      ) : (
                        <IconUser size={20} />
                      )}
                    </div>
                    <div>
                      <span className="font-heading text-sm font-semibold text-foreground block">
                        {m.fullName}
                      </span>
                      <span className="text-xs text-muted-foreground block">
                        {m.email}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-auto pl-13 sm:pl-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
                        isNgoAdmin
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {isNgoAdmin ? "NGO Admin" : "NGO Member"}
                    </span>
                    <span className="text-xs text-muted-foreground hidden md:inline">
                      Joined {new Date(m.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pending Invitations Section (Visible to Admins) */}
      {isAdmin ? (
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
            <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
              No invitations have been sent yet. Click &quot;Invite Team Member&quot; to
              add colleagues.
            </div>
          ) : (
            <div className="overflow-hidden rounded-md border border-border bg-card shadow-sm">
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
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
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
                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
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

                        {/* Action buttons for pending/expired */}
                        {isPending && !isExpired ? (
                          <button
                            type="button"
                            disabled={cancelMutation.isPending}
                            onClick={() => cancelMutation.mutate(inv.id)}
                            className="rounded p-1 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Cancel Invitation"
                            aria-label={`Cancel invitation for ${inv.email}`}
                          >
                            <IconX size={16} />
                          </button>
                        ) : null}

                        {(isExpired || isCancelled) && (
                          <button
                            type="button"
                            disabled={resendMutation.isPending}
                            onClick={() => resendMutation.mutate(inv.id)}
                            className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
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
      ) : null}

      <InviteMemberModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onInvited={() => queryClient.invalidateQueries({ queryKey: ["ngo-members"] })}
      />
    </div>
  );
}
