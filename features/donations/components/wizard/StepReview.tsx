"use client";

import React from "react";
import {
  IconCalendar,
  IconCheck,
  IconCoin,
  IconEdit,
  IconLoader,
  IconMapPin,
  IconPhoto,
  IconTrash,
} from "@tabler/icons-react";
import {
  DONATION_TYPE_LABELS,
  type DonationDraft,
} from "../../types/donation-wizard.types";

interface StepReviewProps {
  draft: DonationDraft;
  update: <K extends keyof DonationDraft>(key: K, value: DonationDraft[K]) => void;
  onEditStep: (stepIndex: number) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  errorMessage: string | null;
}

export function StepReview({
  draft,
  update,
  onEditStep,
  onSubmit,
  isSubmitting,
  errorMessage,
}: StepReviewProps): React.JSX.Element {
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remainingSlots = 5 - draft.images.length;
    const filesToRead = files.slice(0, remainingSlots);

    filesToRead.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          update("images", [...draft.images, reader.result]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number): void => {
    update(
      "images",
      draft.images.filter((_, i) => i !== index),
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">
          Step 5: Photos &amp; Review
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Attach pictures of the items (optional) and confirm details before publishing.
        </p>
      </div>

      {/* Image Upload Area */}
      <div className="space-y-3 rounded-lg border border-border p-4 bg-muted/20">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-foreground flex items-center gap-2">
            <IconPhoto size={18} className="text-primary" />
            <span>Item Photos ({draft.images.length}/5)</span>
          </label>
          {draft.images.length < 5 && (
            <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              <span>+ Add photos</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        {draft.images.length > 0 ? (
          <div className="flex flex-wrap gap-3 pt-2">
            {draft.images.map((img, idx) => (
              <div
                key={idx}
                className="relative h-20 w-20 rounded-md border border-border overflow-hidden bg-card"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img}
                  alt={`Upload ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white hover:bg-destructive"
                  aria-label="Remove image"
                >
                  <IconTrash size={12} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            No photos added yet. Clear photos help NGOs assess and transport items faster.
          </p>
        )}
      </div>

      {/* Detailed Summary Review Cards */}
      <div className="space-y-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <IconCoin size={18} className="text-primary" />
              <span>{draft.title || "Untitled Donation"}</span>
            </div>
            <button
              type="button"
              onClick={() => onEditStep(0)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <IconEdit size={13} /> Edit
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Category: {DONATION_TYPE_LABELS[draft.donationType]} · Donor:{" "}
            {draft.donorType}
          </p>
          <p className="mt-1 text-xs font-semibold text-foreground">
            Quantity: {draft.quantity} {draft.unit}
          </p>
          {draft.description && (
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              {draft.description}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <IconCalendar size={18} className="text-primary" />
              <span>Availability &amp; Schedule</span>
            </div>
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <IconEdit size={13} /> Edit
            </button>
          </div>
          <div className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
            <p>
              From:{" "}
              {draft.availableFrom
                ? new Date(draft.availableFrom).toLocaleString()
                : "Not set"}
            </p>
            <p>
              Until:{" "}
              {draft.availableUntil
                ? new Date(draft.availableUntil).toLocaleString()
                : "Not set"}
            </p>
            {draft.expiryAt && (
              <p className="sm:col-span-2">
                Expiry: {new Date(draft.expiryAt).toLocaleString()}
              </p>
            )}
            {draft.specialInstructions && (
              <p className="sm:col-span-2 mt-1">
                Instructions: {draft.specialInstructions}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <IconMapPin size={18} className="text-primary" />
              <span>Pickup Location</span>
            </div>
            <button
              type="button"
              onClick={() => onEditStep(3)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <IconEdit size={13} /> Edit
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {draft.address || "Address not provided"}
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {errorMessage}
        </div>
      )}

      <button
        type="button"
        disabled={isSubmitting}
        onClick={onSubmit}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <IconLoader size={18} className="animate-spin" />
            <span>Publishing Donation...</span>
          </>
        ) : (
          <>
            <IconCheck size={18} />
            <span>Submit Donation</span>
          </>
        )}
      </button>
    </div>
  );
}
