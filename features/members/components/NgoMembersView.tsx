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
  IconUsers,
  IconEye,
  IconUserMinus,
  IconTrash,
  IconCopy,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import { InviteMemberModal } from "@/features/members/components/InviteMemberModal";

interface MemberItem {
  userId: string;
  fullName: string;
  email: string;
  role: "NGO_ADMIN" | "NGO_MEMBER" | "VOLUNTEER";
  createdAt: string;
  volunteerDetails?: {
    relationshipId: string;
    phone: string;
    location: string;
    skills: string[];
    interests: string[];
    availability: string;
    commitment: string;
    application: Record<string, unknown>;
  };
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
  inviteUrl?: string;
}

interface MembersApiResponse {
  ngo: { id: string; name: string };
  members: MemberItem[];
  groups: Array<{
    id: string;
    groupName: string;
    joinedAt: string;
    details: Record<string, unknown>;
    members: Array<{
      id: string;
      fullName: string;
      emailOrPhone: string;
      ageGroup: string;
      role: string;
    }>;
  }>;
  invitations: InvitationItem[];
  isAdmin: boolean;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    if (value.length === 0) return "Not provided";
    return value
      .map((item) =>
        typeof item === "object" && item !== null ? JSON.stringify(item) : String(item),
      )
      .join(", ");
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function DetailGrid({
  sections,
}: {
  sections: Array<{
    title: string;
    fields: Array<[string, unknown]>;
  }>;
}): React.JSX.Element {
  return (
    <div className="border-t border-border bg-muted/20 p-4">
      <div className="grid gap-4 xl:grid-cols-2">
        {sections.map((section) => (
          <section
            key={section.title}
            className="rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <h5 className="font-heading text-base font-semibold text-foreground">
              {section.title}
            </h5>
            <dl className="mt-3 divide-y divide-border">
              {section.fields.map(([label, value]) => (
                <div
                  key={label}
                  className="grid gap-1 py-2.5 text-sm sm:grid-cols-[180px_1fr]"
                >
                  <dt className="font-medium text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 break-words text-foreground">
                    {formatValue(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}

type DetailSection = {
  title: string;
  fields: Array<[string, unknown]>;
};

function volunteerSections(details: Record<string, unknown>): DetailSection[] {
  return [
    {
      title: "Personal",
      fields: [
        ["Full name", details.full_name],
        ["Email", details.email],
        ["Phone", details.phone],
        ["City", details.city],
        ["State / Region", details.state_region],
        ["Country", details.country],
        ["Date of birth", details.date_of_birth],
        ["Gender", details.gender],
        ["Profile photo path", details.profile_photo_path],
      ],
    },
    {
      title: "Background",
      fields: [
        ["Education level", details.education_level],
        ["Field of study", details.field_of_study],
        ["Institution", details.institution_name],
        ["Currently studying", details.currently_studying],
        ["Current course", details.current_course],
        ["Occupation", details.occupation],
        ["Organization", details.organization_name],
        ["Years of experience", details.years_of_experience],
        ["Languages", details.languages],
        ["Certifications", details.certifications],
      ],
    },
    {
      title: "Volunteering",
      fields: [
        ["Previous volunteering", details.previous_volunteering],
        ["Previous organization", details.previous_organization_name],
        ["Previous role", details.previous_role],
        ["Previous duration", details.previous_duration],
        ["Previous responsibilities", details.previous_responsibilities],
        ["Skills", details.skills],
        ["Interests", details.interests],
        ["Motivation", details.motivation],
        ["Frequency", details.frequency],
        ["Preferred days", details.preferred_days],
        ["Preferred times", details.preferred_times],
        ["Mode", details.volunteering_mode],
        ["Commitment", details.commitment],
        [
          "Duration",
          `${formatValue(details.duration_value)} ${formatValue(details.duration_unit)}`,
        ],
      ],
    },
    {
      title: "Review",
      fields: [
        ["Application status", details.status],
        ["Applied on", details.created_at],
        ["Reviewed at", details.reviewed_at],
        ["Review notes", details.review_notes],
      ],
    },
  ];
}

function groupSections(details: Record<string, unknown>): DetailSection[] {
  return [
    {
      title: "Group",
      fields: [
        ["Group name", details.group_name],
        ["Group type", details.group_type],
        ["Group size", details.group_size],
        ["City", details.city],
        ["Description", details.description],
        ["Logo path", details.group_logo_path],
      ],
    },
    {
      title: "Coordinator",
      fields: [
        ["Full name", details.coordinator_full_name],
        ["Email", details.coordinator_email],
        ["Phone", details.coordinator_phone],
        ["Role", details.coordinator_role],
        ["Communication preference", details.coordinator_communication_preference],
      ],
    },
    {
      title: "Background",
      fields: [
        ["Purpose", details.purpose],
        ["Main activities", details.main_activities],
        ["Existing duration", details.duration_existing],
        ["Previous volunteering", details.previous_volunteering],
        ["Previous organization", details.previous_organization],
        ["Previous activity type", details.previous_activity_type],
        ["Previous duration", details.previous_duration],
        ["Previous description", details.previous_description],
        ["Skills", details.skills],
        ["Interests", details.interests],
        ["Motivation", details.motivation],
      ],
    },
    {
      title: "Availability",
      fields: [
        ["Preferred days", details.preferred_days],
        ["Preferred times", details.preferred_times],
        ["Mode", details.volunteering_mode],
        ["Commitment", details.commitment],
        [
          "Duration",
          `${formatValue(details.duration_value)} ${formatValue(details.duration_unit)}`,
        ],
      ],
    },
    {
      title: "Review",
      fields: [
        ["Application status", details.status],
        ["Applied on", details.created_at],
        ["Reviewed at", details.reviewed_at],
        ["Review notes", details.review_notes],
      ],
    },
  ];
}

export function NgoMembersView(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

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

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <IconUsers size={18} className="text-primary" />
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Approved Volunteer Groups ({groups.length})
          </h3>
        </div>
        {groups.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            Approved group volunteers will appear here.
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((group) => (
              <div key={group.id} className="rounded-md border border-border bg-card p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="font-heading text-sm font-semibold text-foreground">
                      {group.groupName}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Joined {new Date(group.joinedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                      {group.members.length} members
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedGroupId(selectedGroupId === group.id ? null : group.id)
                      }
                      className="inline-flex min-h-10 items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-primary hover:bg-primary/5"
                    >
                      <IconEye size={15} />
                      {selectedGroupId === group.id
                        ? "Hide complete details"
                        : "View complete details"}
                    </button>
                    {isAdmin ? (
                      <button
                        type="button"
                        disabled={removeGroupMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Remove this volunteer group from your NGO? Their group application and member history will be preserved.",
                            )
                          ) {
                            removeGroupMutation.mutate(group.id);
                          }
                        }}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-destructive hover:bg-destructive/10 disabled:opacity-50"
                        title="Remove group connection"
                        aria-label={`Remove ${group.groupName} from active volunteer groups`}
                      >
                        <IconTrash size={17} />
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="mt-3 grid gap-2 border-t border-border pt-3 text-xs text-muted-foreground sm:grid-cols-2">
                  {group.members.map((member) => (
                    <div key={member.id} className="rounded-md bg-muted/30 p-2">
                      <p className="font-semibold text-foreground">
                        {member.fullName} · {member.role}
                      </p>
                      <p>
                        {member.emailOrPhone} · {member.ageGroup}
                      </p>
                    </div>
                  ))}
                </div>
                {selectedGroupId === group.id ? (
                  <DetailGrid sections={groupSections(group.details)} />
                ) : null}
              </div>
            ))}
          </div>
        )}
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
              const isVolunteer = m.role === "VOLUNTEER";
              const isSelectedVolunteer = selectedVolunteerId === m.userId;
              return (
                <div key={m.userId} className="hover:bg-muted/20 transition-colors">
                  <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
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

                    <div className="flex flex-wrap items-center gap-3 self-start pl-13 sm:self-auto sm:pl-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
                          isNgoAdmin
                            ? "bg-primary/10 text-primary border border-primary/20"
                            : isVolunteer
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-muted text-muted-foreground border border-border"
                        }`}
                      >
                        {isNgoAdmin
                          ? "NGO Admin"
                          : isVolunteer
                            ? "Volunteer"
                            : "NGO Member"}
                      </span>
                      <span className="text-xs text-muted-foreground hidden md:inline">
                        Joined {new Date(m.createdAt).toLocaleDateString()}
                      </span>
                      {isVolunteer ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedVolunteerId(isSelectedVolunteer ? null : m.userId)
                          }
                          className="inline-flex min-h-10 items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-primary hover:bg-primary/5"
                        >
                          <IconEye size={15} />
                          {isSelectedVolunteer
                            ? "Hide complete details"
                            : "View complete details"}
                        </button>
                      ) : null}
                      {isVolunteer && isAdmin ? (
                        <button
                          type="button"
                          disabled={removeVolunteerMutation.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Remove this volunteer from your NGO? Their application and profile history will be preserved.",
                              )
                            ) {
                              removeVolunteerMutation.mutate(
                                m.volunteerDetails?.relationshipId || "",
                              );
                            }
                          }}
                          className="inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                          title="Remove volunteer connection"
                          aria-label={`Remove ${m.fullName} from active volunteers`}
                        >
                          <IconUserMinus size={15} /> Remove
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {isSelectedVolunteer && m.volunteerDetails ? (
                    <DetailGrid
                      sections={volunteerSections(m.volunteerDetails.application)}
                    />
                  ) : null}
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
                                className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
                                title="Copy Invitation Link"
                                aria-label={`Copy invitation link for ${inv.email}`}
                              >
                                <IconCopy size={13} />
                                <span>Copy Link</span>
                              </button>
                            )}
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
                          </div>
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
