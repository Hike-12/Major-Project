import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import {
  getBeneficiaryById,
  updateBeneficiary,
  type UpdateBeneficiaryInput,
} from "@/features/beneficiaries/services/beneficiary.service";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    const { id } = await params;

    const beneficiary = await getBeneficiaryById(ngo.ngo.id, id);
    return ok(beneficiary);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { ngo, user } = await requireVerifiedNgoUser();
    const { id } = await params;

    const body = await request.json().catch(() => ({}));
    const input: UpdateBeneficiaryInput = {
      fullName: body.fullName,
      dateOfBirth: body.dateOfBirth,
      gender: body.gender,
      phone: body.phone,
      address: body.address,
      city: body.city,
      state: body.state,
      country: body.country,
      latitude: body.latitude,
      longitude: body.longitude,
      householdSize: body.householdSize,
      notes: body.notes,
    };

    const updated = await updateBeneficiary(ngo.ngo.id, id, input, user.id);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
