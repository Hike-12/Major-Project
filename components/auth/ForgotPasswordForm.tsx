"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { z } from "zod";
import {
  IconMail,
  IconArrowRight,
  IconArrowLeft,
  IconAlertCircle,
  IconCheck,
  IconLoader,
} from "@tabler/icons-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address."),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm(): React.JSX.Element {
  const [isSuccess, setIsSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: ForgotPasswordFormData) => {
    setServerError(null);

    const parsed = forgotPasswordSchema.safeParse(values);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]?.message ?? "Invalid email.";
      setServerError(issue);
      toast.error(issue);
      return;
    }

    try {
      const supabase = createClient();
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const redirectTo = `${origin}/auth/callback?next=/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo,
      });

      if (error) {
        // Do not leak whether the email exists or not, but surface genuine connectivity/rate-limiting errors
        if (error.message.toLowerCase().includes("rate limit")) {
          const msg = "Too many requests. Please wait a few moments before trying again.";
          setServerError(msg);
          toast.error(msg);
          return;
        }
      }

      setIsSuccess(true);
      toast.success("Password reset email sent.");
    } catch {
      const fallback = "Failed to send reset email. Please try again later.";
      setServerError(fallback);
      toast.error(fallback);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center text-center py-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
          <IconCheck size={24} aria-hidden />
        </div>

        <h2 className="font-heading text-lg font-bold text-foreground">
          Check your email
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If an account exists for <strong className="text-foreground">{getValues("email")}</strong>, you will receive a password reset link shortly.
        </p>

        <div className="mt-8 flex flex-col gap-3 w-full">
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <IconArrowLeft size={18} aria-hidden />
            Return to login
          </Link>
          <button
            type="button"
            onClick={() => setIsSuccess(false)}
            className="inline-flex h-10 w-full items-center justify-center rounded-md text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Try another email address
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-5"
      aria-label="Request password reset"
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
        Enter the email address associated with your account and we will send you a link to reset your password.
      </p>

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
              errors.email ? "border-destructive focus-visible:outline-destructive" : "border-border"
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

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <IconLoader size={18} className="animate-spin" aria-hidden />
            <span>Sending link...</span>
          </>
        ) : (
          <>
            <span>Send reset link</span>
            <IconArrowRight size={18} aria-hidden />
          </>
        )}
      </button>

      <div className="text-center pt-2">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <IconArrowLeft size={14} aria-hidden />
          Back to login
        </Link>
      </div>
    </form>
  );
}
