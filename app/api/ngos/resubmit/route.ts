import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import {
  resubmitNgo,
  type FileUploadPayload,
  type ResubmitNgoInput,
} from "@/features/ngo/services/ngo.service";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // Use requireNgoAdmin to get the authenticated user context including the
    // supabase client — this is critical because resubmit_ngo_verification()
    // depends on auth.uid() inside the RPC.
    const { user, supabase } = await requireNgoAdmin();

    const formData = await request.formData();
    const ngoId = formData.get("ngoId") as string | null;
    const name = formData.get("name") as string | null;
    const description = formData.get("description") as string | null;
    const contactEmail = formData.get("contactEmail") as string | null;
    const contactPhone = formData.get("contactPhone") as string | null;
    const address = formData.get("address") as string | null;

    const latRaw = formData.get("latitude") as string | null;
    const lonRaw = formData.get("longitude") as string | null;
    const latitude = latRaw ? parseFloat(latRaw) : null;
    const longitude = lonRaw ? parseFloat(lonRaw) : null;

    const file = formData.get("proof") as File | null;

    if (!ngoId) {
      throw new ValidationError("NGO ID is required.");
    }
    if (!name || name.trim().length === 0) {
      throw new ValidationError("NGO name is required.");
    }

    let proofFile: FileUploadPayload | null = null;
    if (file && typeof file.arrayBuffer === "function" && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      proofFile = {
        buffer,
        name: file.name,
        mimeType: file.type,
        size: file.size,
      };
    }

    const input: ResubmitNgoInput = {
      ngoId,
      name,
      description: description || undefined,
      contactEmail: contactEmail || undefined,
      contactPhone: contactPhone || undefined,
      address: address || undefined,
      latitude: isNaN(latitude as number) ? null : latitude,
      longitude: isNaN(longitude as number) ? null : longitude,
    };

    // Pass the authenticated user's supabase client so auth.uid() is set in the RPC
    const updated = await resubmitNgo(supabase, user.id, input, proofFile);

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
