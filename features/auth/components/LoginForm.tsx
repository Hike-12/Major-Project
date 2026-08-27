"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import {
  IconMail,
  IconLock,
  IconEye,
  IconEyeOff,
  IconArrowRight,
  IconAlertCircle,
  IconLoader,
} from "@tabler/icons-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";
import { resolveDestination, type AuthMeData } from "@/features/auth/hooks/useAuth";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginFormData = z.infer<typeof loginSchema>;

export function LoginForm(): React.JSX.Element {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormData) => {
    setServerError(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (signInError) {
        let message = "Invalid email or password. Please try again.";
        if (signInError.message.toLowerCase().includes("email not confirmed")) {
          message = "Please confirm your email address before logging in.";
        }
        setServerError(message);
        toast.error(message);
        return;
      }

      // Attempt to audit login in background
      fetch("/api/auth/audit-login", { method: "POST" }).catch(() => {});

      // Fetch user profile and NGO context to resolve destination with brief retry
      let authData: AuthMeData | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch("/api/auth/me");
          if (res.ok) {
            const json = await res.json();
            authData = json.data;
            break;
          }
        } catch {
          // Retry
        }
        await new Promise((resolve) => setTimeout(resolve, 150));
      }

      toast.success("Logged in successfully.");

      const defaultDest = authData ? resolveDestination(authData) : "/dashboard";
      let dest = defaultDest;

      if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
        if (
          authData?.profile.role === "PLATFORM_ADMIN" &&
          redirectTo.startsWith("/admin")
        ) {
          dest = redirectTo;
        } else if (
          authData?.ngo?.verification_status === "VERIFIED" &&
          (redirectTo === "/ngo" || redirectTo.startsWith("/ngo/"))
        ) {
          dest = redirectTo;
        } else if (
          redirectTo === "/dashboard" ||
          redirectTo.startsWith("/dashboard/") ||
          redirectTo.startsWith("/ngo-onboarding")
        ) {
          dest = redirectTo;
        }
      }

      // Hydrate queryClient cache immediately to avoid blank or stale view states
      if (authData) {
        queryClient.setQueryData(["auth", "me"], authData);
      } else {
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }

      router.push(dest);
      router.refresh();
    } catch {
      const fallback = "An unexpected error occurred. Please try again.";
      setServerError(fallback);
      toast.error(fallback);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
      aria-label="Log in to ResourceBridge"
    >
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <IconAlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
          <p className="leading-snug">{serverError}</p>
        </div>
      ) : null}

      {/* Email Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="email"
          className="font-heading text-sm font-medium text-foreground"
        >
          Email address
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconMail size={18} aria-hidden />
          </div>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            disabled={isSubmitting}
            placeholder="you@organization.org"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.email
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("email", {
              required: "Email is required.",
            })}
          />
        </div>
        {errors.email ? (
          <p id="email-error" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      {/* Password Input */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="font-heading text-sm font-medium text-foreground"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring rounded-sm"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconLock size={18} aria-hidden />
          </div>
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            disabled={isSubmitting}
            placeholder="••••••••"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.password
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("password", {
              required: "Password is required.",
            })}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring rounded-sm"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <IconEyeOff size={18} aria-hidden />
            ) : (
              <IconEye size={18} aria-hidden />
            )}
          </button>
        </div>
        {errors.password ? (
          <p id="password-error" className="text-xs text-destructive">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <IconLoader size={18} className="animate-spin" aria-hidden />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <span>Log in</span>
            <IconArrowRight size={18} aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
