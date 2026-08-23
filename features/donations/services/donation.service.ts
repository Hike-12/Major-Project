import { createAdminClient } from "@/lib/supabase/admin";
import { AppError, NotFoundError, ValidationError } from "@/lib/errors";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";
import type { Database } from "@/lib/database.types";
import type { CreateDonationInput } from "../schemas";

export type DonationRow = Database["public"]["Tables"]["donations"]["Row"];
const RADIUS_KM = 10;

function distanceInKm(
  firstLatitude: number,
  firstLongitude: number,
  secondLatitude: number,
  secondLongitude: number,
): number {
  const earthRadiusKm = 6371;
  const latitudeDelta = ((secondLatitude - firstLatitude) * Math.PI) / 180;
  const longitudeDelta = ((secondLongitude - firstLongitude) * Math.PI) / 180;
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos((firstLatitude * Math.PI) / 180) *
      Math.cos((secondLatitude * Math.PI) / 180) *
      Math.sin(longitudeDelta / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function expireDonations(): Promise<void> {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: expired, error } = await admin
    .from("donations")
    .update({ status: "EXPIRED" })
    .eq("status", "ACTIVE")
    .or(`available_until.lte.${now},expiry_at.lte.${now}`)
    .select("id, created_by, title");
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);

  await Promise.all(
    (expired || []).map((donation) =>
      recordAuditEvent({
        actorUserId: donation.created_by,
        action: AUDIT_ACTIONS.DONATION_EXPIRED,
        entityType: AUDIT_ENTITY_TYPES.DONATION,
        entityId: donation.id,
        metadata: {
          title: donation.title,
          automated: true,
        },
      }),
    ),
  );
}

function assertDates(input: CreateDonationInput): void {
  const availableFrom = new Date(input.availableFrom);
  const availableUntil = new Date(input.availableUntil);
  const expiryAt = input.expiryAt ? new Date(input.expiryAt) : null;
  if (availableUntil <= availableFrom) {
    throw new ValidationError("Available until must be after available from.");
  }
  if (expiryAt && expiryAt < availableFrom) {
    throw new ValidationError("Expiry time cannot be before availability.");
  }
}

export async function createDonation(
  creatorId: string,
  input: CreateDonationInput,
): Promise<DonationRow> {
  assertDates(input);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("donations")
    .insert({
      created_by: creatorId,
      donation_type: input.donationType,
      title: input.title,
      description: input.description || null,
      quantity: input.quantity,
      unit: input.unit,
      donor_type: input.donorType,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      available_from: input.availableFrom,
      available_until: input.availableUntil,
      expiry_at: input.expiryAt ?? null,
      images: input.images,
      special_instructions: input.specialInstructions || null,
      details: input.details,
      status: "ACTIVE",
    })
    .select()
    .single();
  if (error || !data)
    throw new AppError(
      "DATABASE_ERROR",
      error?.message || "Donation could not be created.",
      500,
    );

  await recordAuditEvent({
    actorUserId: creatorId,
    action: AUDIT_ACTIONS.DONATION_CREATED,
    entityType: AUDIT_ENTITY_TYPES.DONATION,
    entityId: data.id,
    metadata: {
      title: data.title,
      donationType: data.donation_type,
      quantity: data.quantity,
      unit: data.unit,
      status: data.status,
    },
  });

  return data;
}

export async function listOwnDonations(creatorId: string): Promise<DonationRow[]> {
  await expireDonations();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("donations")
    .select("*")
    .eq("created_by", creatorId)
    .order("created_at", { ascending: false });
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return data || [];
}

export async function cancelDonation(
  creatorId: string,
  donationId: string,
): Promise<DonationRow> {
  await expireDonations();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("donations")
    .update({ status: "CANCELLED" })
    .eq("id", donationId)
    .eq("created_by", creatorId)
    .eq("status", "ACTIVE")
    .select()
    .maybeSingle();
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  if (!data) throw new NotFoundError("Active donation not found.");

  await recordAuditEvent({
    actorUserId: creatorId,
    action: AUDIT_ACTIONS.DONATION_CANCELLED,
    entityType: AUDIT_ENTITY_TYPES.DONATION,
    entityId: data.id,
    metadata: {
      title: data.title,
      previousStatus: "ACTIVE",
      newStatus: data.status,
    },
  });

  return data;
}

export async function listNearbyDonations(ngoId: string) {
  await expireDonations();
  const admin = createAdminClient();
  const { data: ngo, error: ngoError } = await admin
    .from("ngos")
    .select("latitude, longitude, verification_status")
    .eq("id", ngoId)
    .maybeSingle();
  if (ngoError) throw new AppError("DATABASE_ERROR", ngoError.message, 500);
  if (
    !ngo ||
    ngo.verification_status !== "VERIFIED" ||
    ngo.latitude === null ||
    ngo.longitude === null
  ) {
    return [];
  }

  const { data, error } = await admin
    .from("donations")
    .select("*")
    .eq("status", "ACTIVE")
    .lte("available_from", new Date().toISOString())
    .gt("available_until", new Date().toISOString());
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);

  return (data || [])
    .map((donation) => ({
      ...donation,
      distance_km: distanceInKm(
        ngo.latitude!,
        ngo.longitude!,
        donation.latitude,
        donation.longitude,
      ),
    }))
    .filter((donation) => donation.distance_km <= RADIUS_KM)
    .sort(
      (first, second) =>
        first.distance_km - second.distance_km ||
        new Date(first.expiry_at || first.available_until).getTime() -
          new Date(second.expiry_at || second.available_until).getTime(),
    );
}

export async function getNearbyDonation(ngoId: string, donationId: string) {
  const donations = await listNearbyDonations(ngoId);
  const donation = donations.find((item) => item.id === donationId);
  if (!donation) throw new NotFoundError("Donation is not available to this NGO.");
  return donation;
}

export async function listAllDonations(): Promise<DonationRow[]> {
  await expireDonations();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("donations")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return data || [];
}
