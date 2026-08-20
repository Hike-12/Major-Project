import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import {
  registerNgo,
  type FileUploadPayload,
  type RegisterNgoInput,
} from "@/lib/services/ngo.service";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { ValidationError } from "@/lib/services/errors";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Check if caller is already signed in
    const supabase = await createServerClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    const fullName = formData.get("fullName") as string | null;
    const email = formData.get("email") as string | null;
    const password = formData.get("password") as string | null;

    const name = formData.get("name") as string | null;
    const description = formData.get("description") as string | null;
    const contactEmail = formData.get("contactEmail") as string | null;
    const contactPhone = formData.get("contactPhone") as string | null;
    const address = formData.get("address") as string | null;
    const city = formData.get("city") as string | null;
    const state = formData.get("state") as string | null;
    const country = formData.get("country") as string | null;

    const latRaw = formData.get("latitude") as string | null;
    const lonRaw = formData.get("longitude") as string | null;
    const latitude = latRaw ? parseFloat(latRaw) : null;
    const longitude = lonRaw ? parseFloat(lonRaw) : null;

    const file = formData.get("proof") as File | null;

    if (!file || typeof file.arrayBuffer !== "function") {
      throw new ValidationError(
        "An official NGO verification proof document is required.",
      );
    }

    if (!name || name.trim().length === 0) {
      throw new ValidationError("NGO name is required.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const proofFile: FileUploadPayload = {
      buffer,
      name: file.name,
      mimeType: file.type,
      size: file.size,
    };

    const input: RegisterNgoInput = {
      fullName: fullName || undefined,
      email: email || undefined,
      password: password || undefined,
      name,
      description: description || undefined,
      contactEmail: contactEmail || undefined,
      contactPhone: contactPhone || undefined,
      address: address || undefined,
      city: city || undefined,
      state: state || undefined,
      country: country || undefined,
      latitude: isNaN(latitude as number) ? null : latitude,
      longitude: isNaN(longitude as number) ? null : longitude,
    };

    const result = await registerNgo(input, proofFile, authUser?.id);

    return ok(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
