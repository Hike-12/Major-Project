import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { AppError } from "@/lib/errors";

type ServerClient = SupabaseClient<Database>;
type PublicNgoRow = Pick<
  Database["public"]["Tables"]["ngos"]["Row"],
  "id" | "name" | "description" | "email" | "phone" | "address" | "latitude" | "longitude"
>;

export interface PublicNgoItem {
  id: string;
  name: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  applicationStatus?: "ACTIVE" | "PENDING" | "CHANGES_REQUESTED" | "REJECTED";
}

export interface ListPublicNgosFilter {
  search?: string;
  limit?: number;
  offset?: number;
}

export interface ListPublicNgosResult {
  ngos: PublicNgoItem[];
  total: number;
}

function toPublicNgo(ngo: PublicNgoRow): PublicNgoItem {
  return {
    id: ngo.id,
    name: ngo.name,
    description: ngo.description,
    email: ngo.email,
    phone: ngo.phone,
    address: ngo.address,
    latitude: ngo.latitude,
    longitude: ngo.longitude,
  };
}

export async function listVerifiedNgos(
  client: ServerClient,
  filter: ListPublicNgosFilter = {},
): Promise<ListPublicNgosResult> {
  const limit = Math.min(Math.max(filter.limit ?? 24, 1), 100);
  const offset = Math.max(filter.offset ?? 0, 0);

  let query = client
    .from("ngos")
    .select("id, name, description, email, phone, address, latitude, longitude", {
      count: "exact",
    })
    .eq("verification_status", "VERIFIED");

  const search = filter.search?.trim();
  if (search) {
    const safeSearch = search.replace(/[%,._()\\]/g, " ").slice(0, 80);
    const term = `%${safeSearch}%`;
    query = query.or(
      `name.ilike.${term},description.ilike.${term},address.ilike.${term}`,
    );
  }

  const { data, count, error } = await query
    .order("name", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  const { data: statusData, error: statusError } = await client.rpc(
    "my_ngo_application_statuses",
  );

  if (statusError) {
    throw new AppError(
      "DATABASE_ERROR",
      "Unable to load your NGO application status.",
      500,
    );
  }

  const statusByNgo = new Map<string, PublicNgoItem["applicationStatus"]>();
  if (Array.isArray(statusData)) {
    for (const status of statusData) {
      if (typeof status !== "object" || status === null || Array.isArray(status))
        continue;
      const ngoId = status.ngo_id;
      const applicationStatus = status.status;
      if (typeof ngoId === "string" && typeof applicationStatus === "string") {
        if (applicationStatus === "ACTIVE") statusByNgo.set(ngoId, "ACTIVE");
        else if (!statusByNgo.has(ngoId)) {
          statusByNgo.set(ngoId, applicationStatus as PublicNgoItem["applicationStatus"]);
        }
      }
    }
  }

  return {
    ngos: (data ?? []).map((ngo) => ({
      ...toPublicNgo(ngo),
      applicationStatus: statusByNgo.get(ngo.id),
    })),
    total: count ?? 0,
  };
}
