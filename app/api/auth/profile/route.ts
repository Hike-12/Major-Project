import { type NextRequest } from "next/server";
import { getAuthContext } from "@/features/auth/services/auth.service";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleApiError, ok } from "@/lib/api/response";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest) {
  try {
    const { user } = await getAuthContext();
    const body = await request.json().catch(() => ({}));

    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : null;

    if (!fullName || fullName.length < 2) {
      throw new ValidationError("Full name must be at least 2 characters.");
    }
    if (fullName.length > 100) {
      throw new ValidationError("Full name must be less than 100 characters.");
    }

    const admin = createAdminClient();

    // 1. Update public.profiles table
    const { data: updatedProfile, error: profileError } = await admin
      .from("profiles")
      .update({ full_name: fullName, updated_at: new Date().toISOString() })
      .eq("id", user.id)
      .select("id, full_name, role")
      .single();

    if (profileError || !updatedProfile) {
      throw new ValidationError(profileError?.message || "Failed to update profile.");
    }

    // 2. Update Supabase Auth user metadata
    await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { full_name: fullName },
    });

    return ok({
      id: updatedProfile.id,
      full_name: updatedProfile.full_name,
      role: updatedProfile.role,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
