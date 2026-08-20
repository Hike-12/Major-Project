"use client";

import React from "react";
import {
  IconUser,
  IconBuildingCommunity,
  IconFileText,
  IconCheck,
} from "@tabler/icons-react";

interface StepReviewProps {
  authUser: { email?: string } | null;
  fullName: string;
  email: string;
  ngoName: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  proofFile: File | null;
}

export function StepReview({
  authUser,
  fullName,
  email,
  ngoName,
  description,
  contactEmail,
  contactPhone,
  address,
  city,
  state,
  country,
  proofFile,
}: StepReviewProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Review &amp; Submit Registration
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Please review your submitted information before submitting for platform admin
          review.
        </p>
      </div>

      <div className="flex flex-col gap-4 text-xs">
        {/* Account summary */}
        <div className="rounded-md border border-border bg-muted/20 p-4">
          <div className="flex items-center gap-2 font-semibold text-foreground mb-2 text-sm">
            <IconUser size={16} className="text-primary" />
            <span>Administrator Account</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-muted-foreground">
            <div>
              <span>Admin Name:</span>
              <strong className="block text-foreground font-medium">
                {authUser ? "Signed In User" : fullName}
              </strong>
            </div>
            <div>
              <span>Login Email:</span>
              <strong className="block text-foreground font-medium">
                {authUser?.email || email}
              </strong>
            </div>
          </div>
        </div>

        {/* NGO details summary */}
        <div className="rounded-md border border-border bg-muted/20 p-4">
          <div className="flex items-center gap-2 font-semibold text-foreground mb-2 text-sm">
            <IconBuildingCommunity size={16} className="text-primary" />
            <span>Organization Profile</span>
          </div>
          <div className="space-y-2 text-muted-foreground">
            <div>
              <span>Organization Name:</span>
              <strong className="block text-foreground font-medium">{ngoName}</strong>
            </div>
            <div>
              <span>Description:</span>
              <p className="text-foreground font-medium leading-relaxed">{description}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span>Contact Email:</span>
                <strong className="block text-foreground font-medium">
                  {contactEmail}
                </strong>
              </div>
              <div>
                <span>Contact Phone:</span>
                <strong className="block text-foreground font-medium">
                  {contactPhone}
                </strong>
              </div>
            </div>
            <div>
              <span>Headquarters Address:</span>
              <strong className="block text-foreground font-medium">
                {address} {city ? `(${city}, ${state || country})` : ""}
              </strong>
            </div>
          </div>
        </div>

        {/* Proof document summary */}
        <div className="rounded-md border border-border bg-muted/20 p-4">
          <div className="flex items-center gap-2 font-semibold text-foreground mb-2 text-sm">
            <IconFileText size={16} className="text-primary" />
            <span>Verification Document</span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Uploaded Proof:</span>
            <strong className="text-foreground font-medium flex items-center gap-1.5">
              <IconCheck size={14} className="text-primary" />
              {proofFile?.name || "Uploaded"}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
