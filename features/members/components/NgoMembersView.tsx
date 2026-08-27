"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { IconMailPlus, IconAlertCircle, IconLoader } from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import { InviteMemberModal } from "@/features/members/components/InviteMemberModal";
import { ActiveMembersSection, type MemberItem } from "./ActiveMembersSection";
import { VolunteerGroupSection, type GroupItem } from "./VolunteerGroupSection";
import {
  PendingInvitationsSection,
  type InvitationItem,
} from "./PendingInvitationsSection";

interface MembersApiResponse {
  ngo: { id: string; name: string };
  members: MemberItem[];
  groups: GroupItem[];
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

  const removeVolunteerMutation = useMutation({
    mutationFn: async (relationshipId: string) => {
      const response = await fetch(`/api/ngo/members?relationshipId=${relationshipId}`, {
        method: "DELETE",
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(json.error?.message || "Failed to remove volunteer connection.");
      return json;
    },
    onSuccess: () => {
      toast.success("Volunteer removed from this NGO. Their history was preserved.");
      queryClient.invalidateQueries({ queryKey: ["ngo-members"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const removeGroupMutation = useMutation({
    mutationFn: async (groupId: string) => {
      const response = await fetch(`/api/ngo/members?groupId=${groupId}`, {
        method: "DELETE",
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(json.error?.message || "Failed to remove group connection.");
      return json;
    },
    onSuccess: () => {
      toast.success(
        "Volunteer group removed from active NGO members. History was preserved.",
      );
      queryClient.invalidateQueries({ queryKey: ["ngo-members"] });
    },
    onError: (err: Error) => toast.error(err.message),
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
        className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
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
  const groups = data?.groups || [];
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

      {/* Approved Volunteer Groups */}
      <VolunteerGroupSection
        groups={groups}
        isAdmin={isAdmin}
        onRemoveGroup={(groupId) => removeGroupMutation.mutate(groupId)}
        isRemovingGroup={removeGroupMutation.isPending}
      />

      {/* Active Members Section */}
      <ActiveMembersSection
        members={members}
        isAdmin={isAdmin}
        onRemoveVolunteer={(relationshipId) =>
          removeVolunteerMutation.mutate(relationshipId)
        }
        isRemovingVolunteer={removeVolunteerMutation.isPending}
      />

      {/* Pending Invitations Section (Visible to Admins) */}
      {isAdmin ? (
        <PendingInvitationsSection
          invitations={invitations}
          onCancel={(id) => cancelMutation.mutate(id)}
          isCancelling={cancelMutation.isPending}
          onResend={(id) => resendMutation.mutate(id)}
          isResending={resendMutation.isPending}
        />
      ) : null}

      <InviteMemberModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onInvited={() => queryClient.invalidateQueries({ queryKey: ["ngo-members"] })}
      />
    </div>
  );
}
