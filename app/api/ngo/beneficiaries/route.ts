import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/lib/services/auth.service";
import {
  listBeneficiaries,
  createBeneficiary,
  type CreateBeneficiaryInput,
} from "@/lib/services/beneficiary.service";
import { ValidationError } from "@/lib/services/errors";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    const { searchParams } = request.nextUrl;

    const search = searchParams.get("q") || undefined;
    const statusParam = searchParams.get("status");
    const status =
      statusParam === "ACTIVE" || statusParam === "INACTIVE"
        ? statusParam
        : undefined;

    const limitRaw = searchParams.get("limit");
    const offsetRaw = searchParams.get("offset");
    const limit = limitRaw ? parseInt(limitRaw, 10) : undefined;
    const offset = offsetRaw ? parseInt(offsetRaw, 10) : undefined;

    const result = await listBeneficiaries(ngo.ngo.id, {
      search,
      status,
      limit,
      offset,
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireVerifiedNgoUser();

    const body = await request.json().catch(() => ({}));
    const fullName = body.fullName as string | undefined;

    if (!fullName || fullName.trim().length === 0) {
      throw new ValidationError("Beneficiary full name is required.");
    }

    const input: CreateBeneficiaryInput = {
      fullName: fullName.trim(),
      dateOfBirth: body.dateOfBirth || null,
      gender: body.gender || null,
      phone: body.phone || null,
      address: body.address || null,
      city: body.city || null,
      state: body.state || null,
      country: body.country || null,
      latitude: typeof body.latitude === "number" ? body.latitude : null,
      longitude: typeof body.longitude === "number" ? body.longitude : null,
      householdSize:
        typeof body.householdSize === "number" ? body.householdSize : 1,
      notes: body.notes || null,
    };

    const overrideDuplicate = Boolean(body.overrideDuplicate);

    const result = await createBeneficiary(
      ctx.ngo.ngo.id,
      ctx.user.id,
      input,
      { overrideDuplicate },
    );

    const statusCode = result.duplicateDetected ? 200 : 201;
    return ok(result, { status: statusCode });
  } catch (error) {
    return handleApiError(error);
  }
}
