"use client";

import { useEffect, useMemo, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";

export interface AuthMeData {
  user: {
    id: string;
    email?: string;
  };
  profile: {
    id: string;
    full_name: string;
    role: "NGO" | "PLATFORM_ADMIN";
  };
  ngo: {
    id: string;
    name: string;
    description?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    verification_status: "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
    verification_rejection_reason?: string | null;
    role: "NGO_ADMIN" | "NGO_MEMBER";
    is_admin: boolean;
    is_verified: boolean;
  } | null;
}

export function resolveDestination(data: AuthMeData | null | undefined): string {
  if (!data) return "/login";
  if (data.profile.role === "PLATFORM_ADMIN") return "/admin";

  if (data.profile.role === "NGO") {
    if (!data.ngo) return "/ngo-onboarding";
    if (data.ngo.verification_status === "VERIFIED") return "/ngo";
    if (data.ngo.verification_status === "PENDING") return "/pending-verification";
    if (
      data.ngo.verification_status === "REJECTED" ||
      data.ngo.verification_status === "SUSPENDED"
    ) {
      return "/rejected-verification";
    }
  }

  return "/login";
}

async function fetchAuthMe(): Promise<AuthMeData | null> {
  const res = await fetch("/api/auth/me");
  if (!res.ok) {
    if (res.status === 401) {
      return null;
    }
    throw new Error("Failed to fetch authenticated user session");
  }
  const json = await res.json();
  return json.data ?? null;
}

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const { data, isLoading, isFetching, error, refetch } = useQuery<AuthMeData | null>({
    queryKey: ["auth", "me"],
    queryFn: fetchAuthMe,
    staleTime: 60 * 1000,
  });

  // Sync Supabase Auth client state changes with TanStack Query cache
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, queryClient]);

  const isAuthenticated = Boolean(data?.user);
  const isPlatformAdmin = data?.profile?.role === "PLATFORM_ADMIN";
  const isNgoUser = data?.profile?.role === "NGO";
  const isVerifiedNgo = Boolean(
    isNgoUser && data?.ngo?.verification_status === "VERIFIED",
  );
  const isPendingNgo = Boolean(isNgoUser && data?.ngo?.verification_status === "PENDING");
  const isRejectedNgo = Boolean(
    isNgoUser && data?.ngo?.verification_status === "REJECTED",
  );
  const isSuspendedNgo = Boolean(
    isNgoUser && data?.ngo?.verification_status === "SUSPENDED",
  );
  const isIncompleteNgo = Boolean(isNgoUser && !data?.ngo);
  const destination = resolveDestination(data);

  const logout = useCallback(
    async (options?: { silent?: boolean }) => {
      try {
        await supabase.auth.signOut();
        // Clear SSR session cookies
        await fetch("/api/auth/logout", { method: "POST" });
        queryClient.setQueryData(["auth", "me"], null);
        queryClient.invalidateQueries();
        if (!options?.silent) {
          toast.info("Logged out successfully.");
        }
        router.push("/login");
        router.refresh();
      } catch {
        toast.error("Failed to log out cleanly.");
      }
    },
    [supabase, queryClient, router],
  );

  return {
    data,
    user: data?.user ?? null,
    profile: data?.profile ?? null,
    ngo: data?.ngo ?? null,
    isLoading,
    isFetching,
    isAuthenticated,
    isPlatformAdmin,
    isNgoUser,
    isVerifiedNgo,
    isPendingNgo,
    isRejectedNgo,
    isSuspendedNgo,
    isIncompleteNgo,
    destination,
    error,
    refetch,
    logout,
  };
}
