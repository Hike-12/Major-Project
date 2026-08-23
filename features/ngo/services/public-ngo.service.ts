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

  return {
    ngos: (data ?? []).map(toPublicNgo),
    total: count ?? 0,
  };
}
