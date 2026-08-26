"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  IconUser,
  IconMail,
  IconLock,
  IconEye,
  IconEyeOff,
  IconArrowRight,
  IconAlertCircle,
  IconCheck,
  IconLoader,
} from "@tabler/icons-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";
import { resolveDestination, type AuthMeData } from "@/features/auth/hooks/useAuth";

const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name must be less than 100 characters."),
    email: z
      .string()
      .trim()
      .min(1, "Email is required.")
      .email("Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(100, "Password must be less than 100 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type SignupFormData = z.infer<typeof signupSchema>;

export function SignupForm(): React.JSX.Element {
  const queryClient = useQueryClient();
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccessEmailSent, setIsSuccessEmailSent] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: SignupFormData) => {
    setServerError(null);

    try {
      const supabase = createClient();
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: {
            full_name: values.fullName.trim(),
          },
        },
      });

      if (signUpError) {
        let message = signUpError.message;
        if (message.toLowerCase().includes("already registered")) {
          message = "An account with this email already exists. Please log in instead.";
        }
        setServerError(message);
        toast.error(message);
        return;
      }

      // If user session is returned immediately (auto-confirm)
      if (signUpData.session) {
        toast.success("Account created successfully! Welcome to ResourceBridge.");

        // Fetch user profile and NGO context to resolve destination
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const json = await res.json();
          const authData: AuthMeData = json.data;
          queryClient.setQueryData(["auth", "me"], authData);
          const dest = resolveDestination(authData);
          router.push(dest);
          router.refresh();
          return;
        }

        queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
        router.push("/dashboard");
        router.refresh();
        return;
      }

      // If email confirmation is required by Supabase Auth configuration
      setIsSuccessEmailSent(values.email);
      toast.success("Verification link sent! Please check your email.");
    } catch {
      const fallback = "An unexpected error occurred during signup. Please try again.";
      setServerError(fallback);
      toast.error(fallback);
    }
  };

  // State 4: Email Verification Success View
  if (isSuccessEmailSent) {
    return (
      <div className="flex flex-col items-center text-center py-4 space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <IconCheck size={26} aria-hidden />
        </div>
        <div className="space-y-1">
          <h3 className="font-heading text-lg font-bold text-foreground">
            Check your email
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
            We sent a verification link to{" "}
            <span className="font-semibold text-foreground">{isSuccessEmailSent}</span>.
            Please click the link in your inbox to complete your account setup.
          </p>
        </div>
        <Link
          href="/login"
          className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span>Back to sign in</span>
          <IconArrowRight size={14} />
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
      aria-label="Create a ResourceBridge account"
    >
      {/* State 3: Error Banner */}
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <IconAlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
          <p className="leading-snug">{serverError}</p>
        </div>
      ) : null}

      {/* Full Name Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="signup-fullName"
          className="font-heading text-sm font-medium text-foreground"
        >
          Full name
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconUser size={18} aria-hidden />
          </div>
          <input
            id="signup-fullName"
            type="text"
            autoComplete="name"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "signup-fullName-error" : undefined}
            disabled={isSubmitting}
            placeholder="Jane Doe"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.fullName
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("fullName")}
          />
        </div>
        {errors.fullName ? (
          <p id="signup-fullName-error" className="text-xs text-destructive">
            {errors.fullName.message}
          </p>
        ) : null}
      </div>

      {/* Email Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="signup-email"
          className="font-heading text-sm font-medium text-foreground"
        >
          Email address
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconMail size={18} aria-hidden />
          </div>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
            disabled={isSubmitting}
            placeholder="you@domain.org"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.email
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("email")}
          />
        </div>
        {errors.email ? (
          <p id="signup-email-error" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      {/* Password Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="signup-password"
          className="font-heading text-sm font-medium text-foreground"
        >
          Password
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconLock size={18} aria-hidden />
          </div>
          <input
            id="signup-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "signup-password-error" : undefined}
            disabled={isSubmitting}
            placeholder="Minimum 8 characters"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.password
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("password")}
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
          <p id="signup-password-error" className="text-xs text-destructive">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      {/* Confirm Password Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="signup-confirmPassword"
          className="font-heading text-sm font-medium text-foreground"
        >
          Confirm password
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconLock size={18} aria-hidden />
          </div>
          <input
            id="signup-confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword ? "signup-confirmPassword-error" : undefined
            }
            disabled={isSubmitting}
            placeholder="Re-enter password"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.confirmPassword
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("confirmPassword")}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring rounded-sm"
            aria-label={
              showConfirmPassword ? "Hide confirm password" : "Show confirm password"
            }
          >
            {showConfirmPassword ? (
              <IconEyeOff size={18} aria-hidden />
            ) : (
              <IconEye size={18} aria-hidden />
            )}
          </button>
        </div>
        {errors.confirmPassword ? (
          <p id="signup-confirmPassword-error" className="text-xs text-destructive">
            {errors.confirmPassword.message}
          </p>
        ) : null}
      </div>

      {/* State 1 & 5: Submit Button with Loading Indicator */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <IconLoader size={18} className="animate-spin" aria-hidden />
            <span>Creating account...</span>
          </>
        ) : (
          <>
            <span>Create account</span>
            <IconArrowRight size={18} aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
