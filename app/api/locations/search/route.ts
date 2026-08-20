import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    suburb?: string;
    county?: string;
    state?: string;
    country?: string;
    postcode?: string;
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const query = searchParams.get("q")?.trim();

    if (!query || query.length < 2) {
      return ok([]);
    }

    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query,
    )}&format=json&addressdetails=1&limit=5`;

    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "ResourceBridge-NGO-Platform/1.0 (relief-coordination-major-project)",
        "Accept-Language": "en",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return ok([]);
    }

    const data: NominatimResult[] = await res.json();

    const formatted = data.map((item) => {
      const city =
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        item.address?.suburb ||
        "";
      const state = item.address?.state || item.address?.county || "";
      const country = item.address?.country || "";

      return {
        id: String(item.place_id),
        displayName: item.display_name,
        name: item.name,
        city,
        state,
        country,
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon),
      };
    });

    return ok(formatted);
  } catch (error) {
    return handleApiError(error);
  }
}
