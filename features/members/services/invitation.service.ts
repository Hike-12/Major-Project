import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import { AppError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { sendNgoInvitationEmail } from "./email.service";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";

type ServerClient = SupabaseClient<Database>;

export interface InviteMemberInput {
  email: string;
}

export interface AcceptNewUserInviteInput {
  fullName: string;
  password: string;
}

export interface NgoMemberItem {
  userId: string;
  fullName: string;
  email: string;
  role: "NGO_ADMIN" | "NGO_MEMBER" | "VOLUNTEER";
  createdAt: string;
  /** Current online/offline status from member_availability table. */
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

export interface NgoVolunteerGroupItem {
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

export interface NgoMembersResult {
  members: NgoMemberItem[];
  groups: NgoVolunteerGroupItem[];
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readStringArray(source: Record<string, unknown>, key: string): string[] {
  const value = source[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" && value.trim() ? value : "Not provided";
}

/**
 * List active members for an NGO.
 */
export async function listNgoMembers(ngoId: string): Promise<NgoMembersResult> {
  const admin = createAdminClient();

  const { data: members, error } = await admin
    .from("ngo_members")
    .select(
      `
      user_id,
      role,
      created_at,
      profiles:user_id (
        id,
        full_name,
        role
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  const { data: usersData } = await admin.auth.admin.listUsers();
  const emailMap = new Map((usersData?.users || []).map((u) => [u.id, u.email]));

  // Fetch availability for all formal members in one query
  const formalUserIds = (members || []).map((m) => m.user_id);
  const { data: availabilityRows } =
    formalUserIds.length > 0
      ? await admin
          .from("member_availability")
          .select("user_id, is_online")
          .in("user_id", formalUserIds)
      : { data: [] };
  const onlineMap = new Map(
    (availabilityRows || []).map((r) => [r.user_id, r.is_online]),
  );

  const teamMembers: NgoMemberItem[] = (members || []).map((m) => {
    const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    return {
      userId: m.user_id,
      fullName: profile?.full_name || "Team Member",
      email: emailMap.get(m.user_id) || "—",
      role: m.role,
      createdAt: m.created_at,
      isOnline: onlineMap.get(m.user_id) ?? false,
    };
  });

  const { data: volunteerRelationships, error: volunteerError } = await admin
    .from("volunteer_ngo_relationships")
    .select(
      `
      joined_at,
      id,
      application_id,
      volunteer_applications (
        id,
        status,
        full_name,
        email,
        phone,
        city,
        state_region,
        country,
        date_of_birth,
        gender,
        profile_photo_path,
        education_level,
        field_of_study,
        institution_name,
        currently_studying,
        current_course,
        occupation,
        organization_name,
        years_of_experience,
        languages,
        certifications,
        previous_volunteering,
        previous_organization_name,
        previous_role,
        previous_duration,
        previous_responsibilities,
        skills,
        interests,
        motivation,
        frequency,
        preferred_days,
        preferred_times,
        volunteering_mode,
        commitment,
        duration_value,
        duration_unit,
        reviewed_at,
        review_notes,
        created_at
      ),
      volunteer_profiles!inner (
        user_id,
        full_name,
        email,
        phone,
        city,
        state_region,
        country,
        profile_data
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE")
    .order("joined_at", { ascending: true });

  if (volunteerError) {
    throw new AppError("DATABASE_ERROR", volunteerError.message, 500);
  }

  const volunteers: NgoMemberItem[] = (volunteerRelationships || []).map(
    (relationship) => {
      const profile = Array.isArray(relationship.volunteer_profiles)
        ? relationship.volunteer_profiles[0]
        : relationship.volunteer_profiles;
      const profileDetails = toRecord(profile?.profile_data);
      const application = Array.isArray(relationship.volunteer_applications)
        ? relationship.volunteer_applications[0]
        : relationship.volunteer_applications;
      const applicationDetails = {
        ...profileDetails,
        ...toRecord(application),
      };
      const preferredDays = readStringArray(applicationDetails, "preferred_days");

      return {
        userId: profile?.user_id || "",
        fullName: profile?.full_name || "Volunteer",
        email: profile?.email || "—",
        role: "VOLUNTEER",
        createdAt: relationship.joined_at,
        volunteerDetails: {
          relationshipId: relationship.id,
          phone: profile?.phone || "—",
          location: [profile?.city, profile?.state_region, profile?.country]
            .filter(Boolean)
            .join(", "),
          skills: readStringArray(applicationDetails, "skills"),
          interests: readStringArray(applicationDetails, "interests"),
          availability: `${readString(applicationDetails, "frequency")} - ${preferredDays.join(", ") || "Days not provided"}`,
          commitment: readString(applicationDetails, "commitment"),
          application: applicationDetails,
        },
      };
    },
  );

  const { data: groups, error: groupsError } = await admin
    .from("volunteer_groups")
    .select(
      `
      id,
      group_name,
      joined_at,
      volunteer_group_applications (
        id,
        status,
        group_name,
        group_type,
        group_size,
        city,
        description,
        group_logo_path,
        coordinator_full_name,
        coordinator_email,
        coordinator_phone,
        coordinator_role,
        coordinator_communication_preference,
        purpose,
        main_activities,
        duration_existing,
        previous_volunteering,
        previous_organization,
        previous_activity_type,
        previous_duration,
        previous_description,
        skills,
        interests,
        motivation,
        members,
        preferred_days,
        preferred_times,
        volunteering_mode,
        commitment,
        duration_value,
        duration_unit,
        reviewed_at,
        review_notes,
        created_at
      ),
      volunteer_group_members (
        id,
        full_name,
        email_or_phone,
        age_group,
        role
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE")
    .order("joined_at", { ascending: true });

  if (groupsError) {
    throw new AppError("DATABASE_ERROR", groupsError.message, 500);
  }

  return {
    members: [...teamMembers, ...volunteers],
    groups: (groups || []).map((group) => ({
      id: group.id,
      groupName: group.group_name,
      joinedAt: group.joined_at,
      details: toRecord(
        Array.isArray(group.volunteer_group_applications)
          ? group.volunteer_group_applications[0]
          : group.volunteer_group_applications,
      ),
      members: (Array.isArray(group.volunteer_group_members)
        ? group.volunteer_group_members
        : []
      ).map((member) => ({
        id: member.id,
        fullName: member.full_name,
        emailOrPhone: member.email_or_phone,
        ageGroup: member.age_group,
        role: member.role,
      })),
    })),
  };
}

export async function removeVolunteerConnection(
  client: ServerClient,
  relationshipId: string,
) {
  const { data, error } = await client.rpc("remove_volunteer_connection", {
    p_relationship_id: relationshipId,
  });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0001" ? 409 : 500;
    throw new AppError(
      status === 403 ? "FORBIDDEN" : status === 409 ? "CONFLICT" : "DATABASE_ERROR",
      error.message,
      status,
    );
  }
  return data;
}

export async function removeVolunteerGroupConnection(
  client: ServerClient,
  groupId: string,
) {
  const { data, error } = await client.rpc("remove_volunteer_group_connection", {
    p_group_id: groupId,
  });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0001" ? 409 : 500;
    throw new AppError(
      status === 403 ? "FORBIDDEN" : status === 409 ? "CONFLICT" : "DATABASE_ERROR",
      error.message,
      status,
    );
  }
  return data;
}

/**
 * List pending and historical invitations for an NGO.
 * Note: Raw invitation tokens are intentionally omitted to prevent leakage.
 */
export async function listNgoInvitations(ngoId: string) {
  const admin = createAdminClient();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  const { data: invitations, error } = await admin
    .from("ngo_invitations")
    .select(
      `
      id,
      email,
      role,
      token,
      status,
      expires_at,
      created_at,
      accepted_at,
      invited_by,
      profiles:invited_by (
        full_name
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  return (invitations || []).map((inv) => {
    const inviter = Array.isArray(inv.profiles) ? inv.profiles[0] : inv.profiles;
    const isPending = inv.status === "PENDING" && new Date(inv.expires_at) > new Date();

    return {
      id: inv.id,
      email: inv.email,
      role: inv.role,
      status: inv.status,
      expiresAt: inv.expires_at,
      createdAt: inv.created_at,
      acceptedAt: inv.accepted_at,
      invitedBy: inviter?.full_name || "NGO Admin",
      inviteUrl: isPending && inv.token ? `${appUrl}/invite/${inv.token}` : undefined,
    };
  });
}

/**
 * Create a new member invitation for the specified NGO.
 */
export async function createNgoInvitation(
  inviterUserId: string,
  inviterNgoId: string,
  inputEmail: string,
) {
  const email = inputEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError("A valid email address is required.");
  }

  const admin = createAdminClient();

  // 1. Check if user with this email is already a member of this NGO
  const { data: existingUsers } = await admin.auth.admin.listUsers();
  const existingUser = existingUsers?.users?.find(
    (u) => u.email?.toLowerCase() === email,
  );

  if (existingUser) {
    const { data: existingMember } = await admin
      .from("ngo_members")
      .select("id")
      .eq("ngo_id", inviterNgoId)
      .eq("user_id", existingUser.id)
      .maybeSingle();

    if (existingMember) {
      throw new ValidationError(
        "This user is already an active member of your organization.",
      );
    }
  }

  // 2. Check for active PENDING invitation for this NGO + email
  const { data: pendingInvite } = await admin
    .from("ngo_invitations")
    .select("id, expires_at")
    .eq("ngo_id", inviterNgoId)
    .eq("email", email)
    .eq("status", "PENDING")
    .maybeSingle();

  if (pendingInvite) {
    if (new Date(pendingInvite.expires_at) <= new Date()) {
      await admin
        .from("ngo_invitations")
        .update({ status: "EXPIRED" })
        .eq("id", pendingInvite.id);
    } else {
      throw new ValidationError(
        "An active pending invitation already exists for this email address.",
      );
    }
  }

  // 3. Generate secure cryptographic token
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: invite, error: insertError } = await admin
    .from("ngo_invitations")
    .insert({
      ngo_id: inviterNgoId,
      email,
      role: "NGO_MEMBER",
      token,
      status: "PENDING",
      invited_by: inviterUserId,
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (insertError || !invite) {
    throw new AppError(
      "DATABASE_ERROR",
      insertError?.message || "Failed to create invitation record.",
      500,
    );
  }

  // 4. Resolve NGO details & inviter profile for the email
  const { data: ngo } = await admin
    .from("ngos")
    .select("name")
    .eq("id", inviterNgoId)
    .single();
  const { data: inviterProfile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", inviterUserId)
    .single();

  const inviterName = inviterProfile?.full_name || "An NGO Administrator";
  const ngoName = ngo?.name || "the NGO";

  const emailResult = await sendNgoInvitationEmail({
    toEmail: email,
    inviterName,
    ngoName,
    invitationToken: token,
  });

  await recordAuditEvent({
    actorUserId: inviterUserId,
    organizationId: inviterNgoId,
    action: AUDIT_ACTIONS.MEMBER_INVITED,
    entityType: AUDIT_ENTITY_TYPES.NGO_INVITATION,
    entityId: invite.id,
    metadata: {
      invitedEmail: email,
      role: invite.role,
    },
  });

  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    status: invite.status,
    expiresAt: invite.expires_at,
    createdAt: invite.created_at,
    inviteUrl: emailResult.inviteUrl,
    emailDelivered: emailResult.emailDelivered,
  };
}

/**
 * Cancel a pending invitation.
 */
export async function cancelNgoInvitation(
  inviterNgoId: string,
  invitationId: string,
  actorUserId?: string,
) {
  const admin = createAdminClient();

  const { data: invite } = await admin
    .from("ngo_invitations")
    .select("id, ngo_id, status, email")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invite || invite.ngo_id !== inviterNgoId) {
    throw new NotFoundError("Invitation not found.");
  }

  if (invite.status !== "PENDING") {
    throw new ValidationError(`Cannot cancel invitation with status "${invite.status}".`);
  }

  const { error } = await admin
    .from("ngo_invitations")
    .update({ status: "CANCELLED" })
    .eq("id", invitationId);

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  if (actorUserId) {
    await recordAuditEvent({
      actorUserId,
      organizationId: inviterNgoId,
      action: AUDIT_ACTIONS.MEMBER_INVITATION_CANCELLED,
      entityType: AUDIT_ENTITY_TYPES.NGO_INVITATION,
      entityId: invitationId,
      metadata: {
        cancelledEmail: invite.email,
      },
    });
  }

  return { success: true };
}

/**
 * Resend an invitation: refreshes the expiration to +7 days, generates a fresh token, and sends an updated email.
 */
export async function resendNgoInvitation(
  inviterUserId: string,
  inviterNgoId: string,
  invitationId: string,
) {
  const admin = createAdminClient();

  const { data: invite } = await admin
    .from("ngo_invitations")
    .select("id, ngo_id, email, status")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invite || invite.ngo_id !== inviterNgoId) {
    throw new NotFoundError("Invitation not found.");
  }

  const newToken = crypto.randomBytes(32).toString("hex");
  const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { error: updateError } = await admin
    .from("ngo_invitations")
    .update({
      token: newToken,
      status: "PENDING",
      expires_at: newExpiresAt,
      invited_by: inviterUserId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", invitationId);

  if (updateError) {
    throw new AppError("DATABASE_ERROR", updateError.message, 500);
  }

  const { data: ngo } = await admin
    .from("ngos")
    .select("name")
    .eq("id", inviterNgoId)
    .single();
  const { data: inviterProfile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", inviterUserId)
    .single();

  const emailResult = await sendNgoInvitationEmail({
    toEmail: invite.email,
    inviterName: inviterProfile?.full_name || "An NGO Administrator",
    ngoName: ngo?.name || "the NGO",
    invitationToken: newToken,
  });

  await recordAuditEvent({
    actorUserId: inviterUserId,
    organizationId: inviterNgoId,
    action: AUDIT_ACTIONS.MEMBER_INVITATION_RESENT,
    entityType: AUDIT_ENTITY_TYPES.NGO_INVITATION,
    entityId: invitationId,
    metadata: {
      invitedEmail: invite.email,
    },
  });

  return {
    success: true,
    expiresAt: newExpiresAt,
    inviteUrl: emailResult.inviteUrl,
    emailDelivered: emailResult.emailDelivered,
  };
}

/**
 * Publicly resolve an invitation by token for the acceptance screen.
 */
export async function getInvitationByToken(token: string) {
  const admin = createAdminClient();

  const { data: invite, error } = await admin
    .from("ngo_invitations")
    .select(
      `
      id,
      email,
      role,
      status,
      expires_at,
      ngos:ngo_id (
        id,
        name,
        description
      )
    `,
    )
    .eq("token", token)
    .maybeSingle();

  if (error || !invite) {
    throw new NotFoundError("Invitation token is invalid or does not exist.");
  }

  const ngo = Array.isArray(invite.ngos) ? invite.ngos[0] : invite.ngos;
  const isExpired =
    new Date(invite.expires_at) <= new Date() || invite.status === "EXPIRED";

  const { data: usersData } = await admin.auth.admin.listUsers();
  const userExists = Boolean(
    usersData?.users?.some((u) => u.email?.toLowerCase() === invite.email.toLowerCase()),
  );

  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    status: isExpired && invite.status === "PENDING" ? "EXPIRED" : invite.status,
    expiresAt: invite.expires_at,
    isExpired,
    isAccepted: invite.status === "ACCEPTED",
    isCancelled: invite.status === "CANCELLED",
    isExistingUser: userExists,
    ngo: {
      id: ngo?.id || "",
      name: ngo?.name || "NGO",
      description: ngo?.description || null,
    },
  };
}

/**
 * Accept invitation for an existing authenticated user.
 */
export async function acceptInvitationForExistingUser(
  token: string,
  userId: string,
  authEmail: string,
) {
  const admin = createAdminClient();

  const { data: invite } = await admin
    .from("ngo_invitations")
    .select("email, status, expires_at")
    .eq("token", token)
    .maybeSingle();

  if (!invite) {
    throw new NotFoundError("Invitation token not found.");
  }

  if (invite.email.toLowerCase() !== authEmail.toLowerCase()) {
    throw new ForbiddenError(
      `You are signed in as ${authEmail}, but this invitation was sent to ${invite.email}. Please sign in with the invited email address.`,
    );
  }

  const { data: result, error } = await admin.rpc("accept_ngo_invitation", {
    p_token: token,
    p_user_id: userId,
  });

  if (error) {
    throw new AppError("ACCEPTANCE_FAILED", error.message, 400);
  }

  const acceptedResult = result as { ngo_id?: string; ngo_name?: string } | null;

  await recordAuditEvent({
    actorUserId: userId,
    organizationId: acceptedResult?.ngo_id || null,
    action: AUDIT_ACTIONS.MEMBER_INVITATION_ACCEPTED,
    entityType: AUDIT_ENTITY_TYPES.NGO_MEMBER,
    entityId: userId,
    metadata: {
      email: authEmail,
      ngoName: acceptedResult?.ngo_name || null,
    },
  });

  return result;
}

/**
 * Create a new user account and accept invitation atomically.
 */
export async function registerAndAcceptInvitation(
  token: string,
  input: AcceptNewUserInviteInput,
) {
  if (!input.fullName?.trim()) {
    throw new ValidationError("Full name is required.");
  }
  if (!input.password || input.password.length < 8) {
    throw new ValidationError("Password must be at least 8 characters long.");
  }

  const admin = createAdminClient();

  const { data: invite } = await admin
    .from("ngo_invitations")
    .select("id, email, status, expires_at, ngo_id")
    .eq("token", token)
    .maybeSingle();

  if (!invite) {
    throw new NotFoundError("Invitation not found.");
  }

  if (invite.status !== "PENDING") {
    throw new ValidationError(
      `This invitation is no longer active (status: ${invite.status}).`,
    );
  }

  if (new Date(invite.expires_at) <= new Date()) {
    await admin.from("ngo_invitations").update({ status: "EXPIRED" }).eq("id", invite.id);
    throw new ValidationError("This invitation has expired.");
  }

  let createdUserId: string | null = null;

  try {
    const { data: userData, error: userError } = await admin.auth.admin.createUser({
      email: invite.email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName.trim() },
    });

    if (userError || !userData.user) {
      if (userError?.message?.toLowerCase().includes("already registered")) {
        throw new ValidationError(
          "An account with this email already exists. Please log in to accept.",
        );
      }
      throw new AppError(
        "AUTH_ERROR",
        userError?.message || "Failed to create account.",
        500,
      );
    }

    createdUserId = userData.user.id;

    await admin.from("profiles").upsert({
      id: createdUserId,
      full_name: input.fullName.trim(),
      role: "USER",
    });

    const { data: result, error: acceptError } = await admin.rpc(
      "accept_ngo_invitation",
      {
        p_token: token,
        p_user_id: createdUserId,
      },
    );

    if (acceptError) {
      throw new AppError("DATABASE_ERROR", acceptError.message, 500);
    }

    const acceptedResult = result as { ngo_name?: string } | null;

    await recordAuditEvent({
      actorUserId: createdUserId,
      organizationId: invite.ngo_id,
      action: AUDIT_ACTIONS.MEMBER_INVITATION_ACCEPTED,
      entityType: AUDIT_ENTITY_TYPES.NGO_MEMBER,
      entityId: createdUserId,
      metadata: {
        email: invite.email,
        ngoName: acceptedResult?.ngo_name || null,
      },
    });

    return {
      success: true,
      userId: createdUserId,
      email: invite.email,
      result,
    };
  } catch (error) {
    if (createdUserId) {
      await admin.auth.admin.deleteUser(createdUserId).catch(() => {});
    }
    throw error;
  }
}
