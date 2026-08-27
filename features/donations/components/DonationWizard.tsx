"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCircleCheck,
  IconPlus,
} from "@tabler/icons-react";
import { StepBasics } from "./wizard/StepBasics";
import { StepDetails } from "./wizard/StepDetails";
import { StepSchedule } from "./wizard/StepSchedule";
import { StepLocation } from "./wizard/StepLocation";
import { StepReview } from "./wizard/StepReview";
import type { DonationDraft } from "../types/donation-wizard.types";

const STEPS = ["Basics", "Item Details", "Availability", "Location", "Review & Submit"];

const initialDraft: DonationDraft = {
  donationType: "FOOD",
  donorType: "Individual",
  title: "",
  description: "",
  quantity: "",
  unit: "",
  availableFrom: "",
  availableUntil: "",
  expiryAt: "",
  specialInstructions: "",
  address: "",
  latitude: null,
  longitude: null,
  images: [],
  details: {},
};

export function DonationWizard(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<DonationDraft>(initialDraft);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const update = <K extends keyof DonationDraft>(
    key: K,
    value: DonationDraft[K],
  ): void => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateDetail = (key: string, value: string): void => {
    setDraft((prev) => ({
      ...prev,
      details: { ...prev.details, [key]: value },
    }));
  };

  const validateStep = (currentStep: number): boolean => {
    setErrorMessage(null);
    if (currentStep === 0) {
      if (!draft.title.trim() || draft.title.trim().length < 2) {
        setErrorMessage("Please enter a donation title (at least 2 characters).");
        return false;
      }
      const qty = Number(draft.quantity);
      if (!draft.quantity || isNaN(qty) || qty <= 0) {
        setErrorMessage("Please enter a valid quantity greater than 0.");
        return false;
      }
      if (!draft.unit.trim()) {
        setErrorMessage("Please specify a unit (e.g. packets, kg, boxes).");
        return false;
      }
    }

    if (currentStep === 2) {
      if (!draft.availableFrom) {
        setErrorMessage("Please select when the items will be available from.");
        return false;
      }
      if (!draft.availableUntil) {
        setErrorMessage("Please select until when the items can be collected.");
        return false;
      }
      if (new Date(draft.availableUntil) <= new Date(draft.availableFrom)) {
        setErrorMessage("Available until time must be after the available from time.");
        return false;
      }
    }

    if (currentStep === 3) {
      if (!draft.address.trim()) {
        setErrorMessage("Please provide a pickup location address.");
        return false;
      }
      if (draft.latitude === null || draft.longitude === null) {
        // Fallback default coordinates if not set from search
        update("latitude", 0);
        update("longitude", 0);
      }
    }

    return true;
  };

  const next = (): void => {
    if (validateStep(step)) {
      setStep((current) => Math.min(current + 1, STEPS.length - 1));
    }
  };

  const prev = (): void => {
    setErrorMessage(null);
    setStep((current) => Math.max(current - 1, 0));
  };

  const submit = async (): Promise<void> => {
    if (!validateStep(step)) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          donationType: draft.donationType,
          title: draft.title.trim(),
          description: draft.description.trim(),
          quantity: Number(draft.quantity),
          unit: draft.unit.trim(),
          donorType: draft.donorType.trim() || "Individual",
          address: draft.address.trim(),
          latitude: draft.latitude ?? 0,
          longitude: draft.longitude ?? 0,
          availableFrom: new Date(draft.availableFrom).toISOString(),
          availableUntil: new Date(draft.availableUntil).toISOString(),
          expiryAt: draft.expiryAt ? new Date(draft.expiryAt).toISOString() : null,
          images: draft.images,
          specialInstructions: draft.specialInstructions.trim() || null,
          details: draft.details,
        }),
      });

      const payload = await response.json();
      setIsSubmitting(false);

      if (!response.ok) {
        setErrorMessage(payload.error?.message || "Donation could not be created.");
        return;
      }

      setIsSuccess(true);
      void queryClient.invalidateQueries({ queryKey: ["my-donations"] });
    } catch {
      setIsSubmitting(false);
      setErrorMessage("An unexpected network error occurred. Please try again.");
    }
  };

  const resetWizard = (): void => {
    setDraft(initialDraft);
    setStep(0);
    setIsSuccess(false);
    setErrorMessage(null);
  };

  if (isSuccess) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-emerald-200 bg-card p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
          <IconCircleCheck size={36} />
        </div>
        <h3 className="mt-4 font-heading text-xl font-bold text-foreground">
          Donation Published Successfully!
        </h3>
        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
          Your donation <strong className="text-foreground">{draft.title}</strong> has
          been created and verified NGOs within 10 km have been notified.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={resetWizard}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <IconPlus size={16} />
            <span>Donate More Items</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stepper Progress Header */}
      <nav
        aria-label="Donation progress"
        className="grid grid-cols-2 gap-2 sm:grid-cols-5"
      >
        {STEPS.map((name, index) => {
          const isDone = index < step;
          const isCurrent = index === step;
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                if (index < step) setStep(index);
              }}
              disabled={index > step}
              className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-semibold transition ${
                isCurrent
                  ? "border-primary bg-primary/10 text-primary"
                  : isDone
                    ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400"
                    : "border-border text-muted-foreground opacity-60"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                  isDone
                    ? "bg-emerald-600 text-white"
                    : isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background"
                }`}
              >
                {isDone ? <IconCheck size={13} /> : index + 1}
              </span>
              <span className="truncate">{name}</span>
            </button>
          );
        })}
      </nav>

      {/* Step View Content Container */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-7">
        {step === 0 && <StepBasics draft={draft} update={update} />}
        {step === 1 && <StepDetails draft={draft} updateDetail={updateDetail} />}
        {step === 2 && <StepSchedule draft={draft} update={update} />}
        {step === 3 && <StepLocation draft={draft} update={update} />}
        {step === 4 && (
          <StepReview
            draft={draft}
            update={update}
            onEditStep={setStep}
            onSubmit={submit}
            isSubmitting={isSubmitting}
            errorMessage={errorMessage}
          />
        )}

        {errorMessage && step !== 4 && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
          >
            {errorMessage}
          </div>
        )}
      </div>

      {/* Wizard Footer Navigation Controls */}
      {step < 4 && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={prev}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border px-4 text-xs font-semibold text-muted-foreground hover:bg-muted disabled:opacity-40"
          >
            <IconArrowLeft size={16} />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={next}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <span>Continue</span>
            <IconArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
