import type { User, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";

type ServerClient = SupabaseClient<Database>;
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type NgoMemberRow = Database["public"]["Tables"]["ngo_members"]["Row"];
type NgoRow = Database["public"]["Tables"]["ngos"]["Row"];

/**
 * Verified authentication context for the current request.
 * `user` comes from the validated session (never trusted from the client);
 * `profile` is the matching row in `profiles` guarded by RLS.
 */
export interface AuthContext {
  supabase: ServerClient;
  user: User;
  profile: ProfileRow;
}

/** NGO membership for the current user, with the joined NGO row. */
export interface NgoMembership {
  membership: NgoMemberRow;
  ngo: NgoRow;
}

export type NgoUserContext = AuthContext & { ngo: NgoMembership };
export type NgoAdminContext = NgoUserContext;

/**
 * Resolve the authenticated user + profile for the current request.
 * Throws UnauthorizedError when there is no valid session or profile.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new UnauthorizedError();
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) {
    throw new UnauthorizedError("User profile could not be resolved.");
  }

  return { supabase, user, profile };
}

export function isPlatformAdmin(profile: ProfileRow): boolean {
  return profile.role === "PLATFORM_ADMIN";
}

export function isNgoUser(ngo: NgoMembership | null | undefined): boolean {
  return Boolean(ngo);
}

export function isNgoAdmin(membership: NgoMemberRow): boolean {
  return membership.role === "NGO_ADMIN";
}

export function isNgoVerified(ngo: NgoRow): boolean {
  return ngo.verification_status === "VERIFIED";
}

/**
 * Resolve the current user's NGO membership, or null if none exists.
 * Safe for platform admins and general users (who do not hold an NGO membership).
 */
export async function getNgoContext(
  supabase: ServerClient,
  userId: string,
): Promise<NgoMembership | null> {
  const { data: membership } = await supabase
    .from("ngo_members")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership) return null;

  const { data: ngo } = await supabase
    .from("ngos")
    .select("*")
    .eq("id", membership.ngo_id)
    .maybeSingle();
  if (!ngo) return null;

  return { membership, ngo };
}

/** Require a valid session. Returns the resolved auth context. */
export async function requireAuth(): Promise<AuthContext> {
  return getAuthContext();
}

/**
 * Require the signed-in user to be a platform admin.
 * The platform admin is provisioned through scripts, never via public signup,
 * and this guard is the gate for all platform-admin-only routes.
 */
export async function requirePlatformAdmin(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!isPlatformAdmin(ctx.profile)) {
    throw new ForbiddenError("Platform admin access required.");
  }
  return ctx;
}

/**
 * Require the signed-in user to be a member of an NGO.
 * Attaches the NGO membership + NGO row to the context.
 */
export async function requireNgoUser(): Promise<NgoUserContext> {
  const ctx = await getAuthContext();
  const ngo = await getNgoContext(ctx.supabase, ctx.user.id);
  if (!ngo) {
    throw new ForbiddenError("User is not a member of any NGO.");
  }
  return { ...ctx, ngo };
}

/** Require the signed-in user to be an NGO admin of their NGO. */
export async function requireNgoAdmin(): Promise<NgoAdminContext> {
  const ctx = await requireNgoUser();
  if (!isNgoAdmin(ctx.ngo.membership)) {
    throw new ForbiddenError("NGO admin access required for this action.");
  }
  return ctx;
}

/**
 * Require the signed-in user to be a verified member of an approved NGO.
 * Used to protect the normal /ngo application.
 */
export async function requireVerifiedNgoUser(): Promise<NgoUserContext> {
  const ctx = await requireNgoUser();
  if (!isNgoVerified(ctx.ngo.ngo)) {
    throw new ForbiddenError(
      ctx.ngo.ngo.verification_status === "PENDING"
        ? "NGO verification is pending review."
        : ctx.ngo.ngo.verification_status === "SUSPENDED"
          ? "NGO organization is currently suspended."
          : "NGO verification was rejected.",
    );
  }
  return ctx;
}

/**
 * Require the signed-in user to be an admin of a verified NGO.
 * Used to protect high-privilege NGO operations such as claiming donations.
 */
export async function requireVerifiedNgoAdmin(): Promise<NgoAdminContext> {
  const ctx = await requireNgoAdmin();
  if (!isNgoVerified(ctx.ngo.ngo)) {
    throw new ForbiddenError(
      ctx.ngo.ngo.verification_status === "PENDING"
        ? "NGO verification is pending review."
        : ctx.ngo.ngo.verification_status === "SUSPENDED"
          ? "NGO organization is currently suspended."
          : "NGO verification was rejected.",
    );
  }
  return ctx;
}
