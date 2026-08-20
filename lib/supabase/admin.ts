import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Privileged Supabase admin client using the service-role (secret) key.
 *
 * Server-only. Never import this module from client code — the `server-only`
 * marker makes the bundler fail the build if it is, and the secret key is
 * additionally rejected by Supabase when a browser User-Agent is sent.
 *
 * Used by backend services and scripts that legitimately bypass RLS
 * (e.g. creating the platform admin, health checks, user provisioning).
 */
export function createAdminClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY environment variables.",
    );
  }

  return createClient<Database>(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
