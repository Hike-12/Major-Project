"use client";

import React, { useState } from "react";
import { IconUsers, IconEye, IconX, IconTrash } from "@tabler/icons-react";
import { MemberDetailGrid, groupSections } from "./MemberDetailGrid";

export interface GroupItem {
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
}

export function VolunteerGroupSection({
  groups,
  isAdmin,
  onRemoveGroup,
  isRemovingGroup,
}: {
  groups: GroupItem[];
  isAdmin: boolean;
  onRemoveGroup: (groupId: string) => void;
  isRemovingGroup: boolean;
}): React.JSX.Element {
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <IconUsers size={18} className="text-primary" />
        <h3 className="font-heading text-sm font-semibold text-foreground">
          Approved Volunteer Groups ({groups.length})
        </h3>
      </div>
      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          Approved group volunteers will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <div
              key={group.id}
              className="rounded-xl border border-border bg-card p-4 shadow-xs"
            >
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
                    {selectedGroupId === group.id ? (
                      <IconX size={15} />
                    ) : (
                      <IconEye size={15} />
                    )}
                    {selectedGroupId === group.id
                      ? "Close details"
                      : "View complete details"}
                  </button>
                  {isAdmin ? (
                    <button
                      type="button"
                      disabled={isRemovingGroup}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Remove this volunteer group from your NGO? Their group application and member history will be preserved.",
                          )
                        ) {
                          onRemoveGroup(group.id);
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
                  <div key={member.id} className="rounded-lg bg-muted/30 p-2">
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
                <MemberDetailGrid sections={groupSections(group.details)} />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
