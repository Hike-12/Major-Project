"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import {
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

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm(): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasValidSession, setHasValidSession] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  // Verify that the user has an active session from the reset link exchange
  useEffect(() => {
    async function checkSession() {
      if (urlError) {
        setIsCheckingSession(false);
        return;
      }

      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          setHasValidSession(true);
        }
      } catch (err) {
        console.error("Error checking recovery session:", err);
      } finally {
        setIsCheckingSession(false);
      }
    }

    checkSession();
  }, [urlError]);

  const onSubmit = async (values: ResetPasswordFormData) => {
    setServerError(null);

    const parsed = resetPasswordSchema.safeParse(values);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message ?? "Invalid input.";
      setServerError(issue);
      toast.error(issue);
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });

      if (error) {
        setServerError(error.message);
        toast.error(error.message);
        return;
      }

      setIsSuccess(true);
      toast.success("Password updated successfully.");

      // Clear recovery session so user logs in cleanly with new credentials
      await supabase.auth.signOut();

      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch {
      const fallback = "Failed to update password. Please try again.";
      setServerError(fallback);
      toast.error(fallback);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
        <IconLoader size={24} className="animate-spin text-primary" aria-hidden />
        <p className="text-sm text-muted-foreground">Verifying reset link...</p>
      </div>
    );
  }

  if (urlError || !hasValidSession) {
    return (
      <div className="flex flex-col items-center text-center py-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-4">
          <IconAlertCircle size={24} aria-hidden />
        </div>

        <h2 className="font-heading text-lg font-bold text-foreground">
          Invalid or Expired Link
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This password reset link has expired or is invalid. Please request a new link to reset your password.
        </p>

        <div className="mt-8 w-full">
          <Link
            href="/forgot-password"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
          >
            Request new reset link
            <IconArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center text-center py-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
          <IconCheck size={24} aria-hidden />
        </div>

        <h2 className="font-heading text-lg font-bold text-foreground">
          Password updated!
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Your password has been successfully updated. Redirecting you to the login page...
        </p>

        <div className="mt-8 w-full">
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
          >
            Go to login
            <IconArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-5"
      aria-label="Set new password"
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

      <p className="text-sm text-muted-foreground leading-relaxed">
        Enter your new password below. It must be at least 8 characters.
      </p>

      {/* New Password Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="font-heading text-sm font-medium text-foreground"
        >
          New password
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconLock size={18} aria-hidden />
          </div>
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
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
              minLength: {
                value: 8,
                message: "Password must be at least 8 characters long.",
              },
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

      {/* Confirm Password Input */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="confirmPassword"
          className="font-heading text-sm font-medium text-foreground"
        >
          Confirm new password
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
            <IconLock size={18} aria-hidden />
          </div>
          <input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword ? "confirmPassword-error" : undefined
            }
            disabled={isSubmitting}
            placeholder="••••••••"
            className={`h-11 w-full rounded-md border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50 ${
              errors.confirmPassword
                ? "border-destructive focus-visible:outline-destructive"
                : "border-border"
            }`}
            {...register("confirmPassword", {
              required: "Please confirm your password.",
            })}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring rounded-sm"
            aria-label={
              showConfirmPassword ? "Hide password" : "Show password"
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
          <p id="confirmPassword-error" className="text-xs text-destructive">
            {errors.confirmPassword.message}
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
            <span>Updating password...</span>
          </>
        ) : (
          <>
            <span>Save new password</span>
            <IconArrowRight size={18} aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
