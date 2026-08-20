import { NextResponse } from "next/server";
import {
  getAuthContext,
  getNgoContext,
  isNgoAdmin,
  isNgoUser,
  isNgoVerified,
} from "@/lib/services/auth.service";
import { handleApiError } from "@/lib/api/response";

export const runtime = "nodejs";

/**
 * Returns the signed-in user's identity, platform role and NGO context.
 * The frontend consumes this to drive routing/authorization UI.
 */
export async function GET() {
  try {
    const { user, profile, supabase } = await getAuthContext();

    const ngo = isNgoUser(profile)
      ? await getNgoContext(supabase, user.id)
      : null;

    return NextResponse.json({
      data: {
        user: { id: user.id, email: user.email },
        profile: { id: profile.id, full_name: profile.full_name, role: profile.role },
        ngo: ngo
          ? {
              id: ngo.ngo.id,
              name: ngo.ngo.name,
              description: ngo.ngo.description,
              email: ngo.ngo.email,
              phone: ngo.ngo.phone,
              address: ngo.ngo.address,
              latitude: ngo.ngo.latitude,
              longitude: ngo.ngo.longitude,
              verification_status: ngo.ngo.verification_status,
              verification_rejection_reason: ngo.ngo.verification_rejection_reason,
              role: ngo.membership.role,
              is_admin: isNgoAdmin(ngo.membership),
              is_verified: isNgoVerified(ngo.ngo),
            }
          : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}