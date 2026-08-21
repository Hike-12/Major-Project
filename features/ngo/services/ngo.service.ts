import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { AppError, ForbiddenError, ValidationError } from "@/lib/errors";
import type { Database } from "@/lib/database.types";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";

export interface RegisterNgoInput {
  fullName?: string;
  email?: string;
  password?: string;
  name: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface FileUploadPayload {
  buffer: Buffer;
  name: string;
  mimeType: string;
  size: number;
}

export interface ResubmitNgoInput {
  ngoId: string;
  name: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
}

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function validateProofFile(file: FileUploadPayload | null | undefined): void {
  if (!file) {
    throw new ValidationError("An official NGO verification proof document is required.");
  }

  if (!ALLOWED_MIME_TYPES.has(file.mimeType.toLowerCase())) {
    throw new ValidationError(
      "Unsupported file format. Please upload a PDF, JPG, or PNG document.",
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new ValidationError(
      "File size exceeds the 5 MB limit. Please upload a smaller file.",
    );
  }
}

/**
 * Register a new NGO and optionally create the founding NGO Admin account in a single atomic flow.
 */
export async function registerNgo(
  input: RegisterNgoInput,
  proofFile: FileUploadPayload,
  authenticatedUserId?: string,
) {
  validateProofFile(proofFile);

  if (!input.name || input.name.trim().length === 0) {
    throw new ValidationError("NGO name is required.");
  }

  const admin = createAdminClient();
  let createdUserId: string | null = null;
  let uploadedFilePath: string | null = null;

  try {
    let userId = authenticatedUserId;

    if (!userId) {
      if (!input.email || !input.password || !input.fullName) {
        throw new ValidationError("Account full name, email, and password are required.");
      }

      const { data: userData, error: userError } = await admin.auth.admin.createUser({
        email: input.email.trim(),
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.fullName.trim() },
      });

      if (userError) {
        if (userError.message.toLowerCase().includes("already registered")) {
          throw new ValidationError(
            "An account with this email address already exists. Please log in first.",
          );
        }
        throw new ValidationError(userError.message);
      }

      if (!userData.user) {
        throw new AppError("INTERNAL_ERROR", "Failed to create user account.", 500);
      }

      userId = userData.user.id;
      createdUserId = userId;

      await admin.from("profiles").upsert({
        id: userId,
        full_name: input.fullName.trim(),
        role: "USER",
      });
    } else {
      const { data: existingMembership } = await admin
        .from("ngo_members")
        .select("ngo_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (existingMembership) {
        throw new ValidationError(
          "You already belong to an NGO and cannot register a second organization.",
        );
      }
    }

    const sanitizedExt = proofFile.name.split(".").pop() || "pdf";
    const fileName = `${Date.now()}_proof.${sanitizedExt}`;
    uploadedFilePath = `${userId}/${fileName}`;

    const { error: uploadError } = await admin.storage
      .from("ngo-verification-proofs")
      .upload(uploadedFilePath, proofFile.buffer, {
        contentType: proofFile.mimeType,
        upsert: false,
      });

    if (uploadError) {
      throw new AppError(
        "STORAGE_ERROR",
        `Failed to upload proof document: ${uploadError.message}`,
        500,
      );
    }

    let fullAddress = input.address?.trim() || "";
    const extraParts = [input.city, input.state, input.country]
      .filter(Boolean)
      .map((s) => s?.trim());
    if (extraParts.length > 0 && !fullAddress.includes(extraParts[0]!)) {
      fullAddress = fullAddress
        ? `${fullAddress}, ${extraParts.join(", ")}`
        : extraParts.join(", ");
    }

    const { data: ngo, error: ngoError } = await admin
      .from("ngos")
      .insert({
        name: input.name.trim(),
        description: input.description?.trim() || null,
        email: input.contactEmail?.trim() || null,
        phone: input.contactPhone?.trim() || null,
        address: fullAddress || null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        verification_status: "PENDING",
        verification_proof_path: uploadedFilePath,
      })
      .select()
      .single();

    if (ngoError || !ngo) {
      throw new AppError(
        "DATABASE_ERROR",
        ngoError?.message || "Failed to create NGO record.",
        500,
      );
    }

    const { error: memberError } = await admin.from("ngo_members").insert({
      ngo_id: ngo.id,
      user_id: userId,
      role: "NGO_ADMIN",
    });

    if (memberError) {
      throw new AppError(
        "DATABASE_ERROR",
        `Failed to assign NGO admin: ${memberError.message}`,
        500,
      );
    }

    await recordAuditEvent({
      actorUserId: userId,
      organizationId: ngo.id,
      action: AUDIT_ACTIONS.NGO_CREATED,
      entityType: AUDIT_ENTITY_TYPES.NGO,
      entityId: ngo.id,
      metadata: {
        ngoName: ngo.name,
        contactEmail: ngo.email,
      },
    });

    return {
      userId,
      ngoId: ngo.id,
      ngo,
    };
  } catch (error) {
    if (uploadedFilePath) {
      await admin.storage
        .from("ngo-verification-proofs")
        .remove([uploadedFilePath])
        .catch(() => {});
    }

    if (createdUserId) {
      await admin.auth.admin.deleteUser(createdUserId).catch(() => {});
    }

    throw error;
  }
}

/**
 * Resubmit an NGO registration for review (e.g. after a rejection).
 *
 * @param userClient - The authenticated Supabase client for the calling user.
 *   Required because `resubmit_ngo_verification()` uses `auth.uid()` internally
 *   to enforce admin access. Passing the service-role admin client would cause
 *   `auth.uid()` to return null, making every resubmission fail.
 * @param userId - The authenticated user's ID (used for storage path scoping).
 */
export async function resubmitNgo(
  userClient: SupabaseClient<Database>,
  userId: string,
  input: ResubmitNgoInput,
  proofFile?: FileUploadPayload | null,
) {
  // Authorization check via authenticated client (RLS + auth.uid() in scope)
  const { data: member } = await userClient
    .from("ngo_members")
    .select("role")
    .eq("ngo_id", input.ngoId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!member || member.role !== "NGO_ADMIN") {
    throw new ForbiddenError("Only an NGO Admin can resubmit verification.");
  }

  // Storage upload still uses admin client (no user-level insert policy on storage)
  const admin = createAdminClient();
  let uploadedFilePath: string | null = null;
  if (proofFile) {
    validateProofFile(proofFile);
    const ext = proofFile.name.split(".").pop() || "pdf";
    uploadedFilePath = `${userId}/${Date.now()}_resubmit_proof.${ext}`;

    const { error: uploadErr } = await admin.storage
      .from("ngo-verification-proofs")
      .upload(uploadedFilePath, proofFile.buffer, {
        contentType: proofFile.mimeType,
        upsert: false,
      });

    if (uploadErr) {
      throw new AppError(
        "STORAGE_ERROR",
        `Failed to upload proof document: ${uploadErr.message}`,
        500,
      );
    }
  }

  // RPC call uses authenticated user client so auth.uid() resolves correctly inside the function
  const { data: updatedNgo, error } = await userClient.rpc("resubmit_ngo_verification", {
    p_ngo_id: input.ngoId,
    p_name: input.name.trim(),
    p_description: input.description?.trim() || undefined,
    p_email: input.contactEmail?.trim() || undefined,
    p_phone: input.contactPhone?.trim() || undefined,
    p_address: input.address?.trim() || undefined,
    p_latitude: input.latitude ?? undefined,
    p_longitude: input.longitude ?? undefined,
    p_proof_path: uploadedFilePath || undefined,
  });

  if (error) {
    if (uploadedFilePath) {
      await admin.storage
        .from("ngo-verification-proofs")
        .remove([uploadedFilePath])
        .catch(() => {});
    }
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  await recordAuditEvent({
    actorUserId: userId,
    organizationId: input.ngoId,
    action: AUDIT_ACTIONS.NGO_RESUBMITTED,
    entityType: AUDIT_ENTITY_TYPES.NGO,
    entityId: input.ngoId,
    metadata: {
      ngoName: input.name,
    },
  });

  return updatedNgo;
}

/**
 * Update details of an NGO that is currently pending verification.
 */
export async function updatePendingNgoDetails(
  userId: string,
  ngoId: string,
  data: {
    name: string;
    description?: string;
    contactEmail?: string;
    contactPhone?: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
  },
) {
  const admin = createAdminClient();

  const { data: member } = await admin
    .from("ngo_members")
    .select("role")
    .eq("ngo_id", ngoId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!member || member.role !== "NGO_ADMIN") {
    throw new ForbiddenError("Only an NGO Admin can update organization details.");
  }

  const { data: ngo } = await admin
    .from("ngos")
    .select("verification_status")
    .eq("id", ngoId)
    .single();
  if (!ngo || ngo.verification_status !== "PENDING") {
    throw new ValidationError(
      "Only pending NGOs can edit basic details without a full resubmission.",
    );
  }

  const { data: updated, error } = await admin
    .from("ngos")
    .update({
      name: data.name.trim(),
      description: data.description?.trim() || null,
      email: data.contactEmail?.trim() || null,
      phone: data.contactPhone?.trim() || null,
      address: data.address?.trim() || null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", ngoId)
    .select()
    .single();

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  await recordAuditEvent({
    actorUserId: userId,
    organizationId: ngoId,
    action: AUDIT_ACTIONS.NGO_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.NGO,
    entityId: ngoId,
    metadata: {
      ngoName: updated.name,
    },
  });

  return updated;
}
