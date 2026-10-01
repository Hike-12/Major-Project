"use client";

import React, { useState } from "react";
import {
  IconUserCheck,
  IconShield,
  IconUser,
  IconEye,
  IconX,
  IconUserMinus,
} from "@tabler/icons-react";
import { MemberDetailGrid, volunteerSections } from "./MemberDetailGrid";
import { MemberStatusBadge } from "@/features/availability/components/MemberStatusBadge";

export interface MemberItem {
  userId: string;
  fullName: string;
  email: string;
  role: "NGO_ADMIN" | "NGO_MEMBER" | "VOLUNTEER";
  createdAt: string;
  /** Optional: persisted online/offline status from member_availability */
  isOnline?: boolean;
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

export function ActiveMembersSection({
  members,
  isAdmin,
  onRemoveVolunteer,
  isRemovingVolunteer,
}: {
  members: MemberItem[];
  isAdmin: boolean;
  onRemoveVolunteer: (relationshipId: string) => void;
  isRemovingVolunteer: boolean;
}): React.JSX.Element {
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconUserCheck size={18} className="text-primary" />
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Active Members ({members.length})
          </h3>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="divide-y divide-border">
          {members.map((m) => {
            const isNgoAdmin = m.role === "NGO_ADMIN";
            const isVolunteer = m.role === "VOLUNTEER";
            const isSelectedVolunteer = selectedVolunteerId === m.userId;
            return (
              <div key={m.userId} className="hover:bg-muted/20 transition-colors">
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground font-semibold">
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
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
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
                    {m.isOnline !== undefined && (
                      <MemberStatusBadge isOnline={m.isOnline} />
                    )}
                    {isVolunteer ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedVolunteerId(isSelectedVolunteer ? null : m.userId)
                        }
                        className="inline-flex min-h-10 items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-primary hover:bg-primary/5"
                      >
                        {isSelectedVolunteer ? (
                          <IconX size={15} />
                        ) : (
                          <IconEye size={15} />
                        )}
                        {isSelectedVolunteer ? "Close details" : "View complete details"}
                      </button>
                    ) : null}
                    {isVolunteer && isAdmin ? (
                      <button
                        type="button"
                        disabled={isRemovingVolunteer}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Remove this volunteer from your NGO? Their application and profile history will be preserved.",
                            )
                          ) {
                            onRemoveVolunteer(m.volunteerDetails?.relationshipId || "");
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
                  <MemberDetailGrid
                    sections={volunteerSections(m.volunteerDetails.application)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
