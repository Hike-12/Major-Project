"use client";

import React from "react";
import {
  DONATION_TYPE_LABELS,
  type DonationDraft,
} from "../../types/donation-wizard.types";

interface StepDetailsProps {
  draft: DonationDraft;
  updateDetail: (key: string, value: string) => void;
}

export function StepDetails({
  draft,
  updateDetail,
}: StepDetailsProps): React.JSX.Element {
  const detailField = (
    key: string,
    label: string,
    type = "text",
    placeholder?: string,
  ): React.JSX.Element => (
    <label key={key} className="space-y-1.5 text-sm font-medium text-foreground">
      <span>{label}</span>
      <input
        type={type}
        value={String(draft.details[key] || "")}
        onChange={(event) => updateDetail(key, event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );

  const renderCategoryFields = (): React.JSX.Element[] => {
    switch (draft.donationType) {
      case "FOOD":
        return [
          detailField(
            "foodType",
            "Food Type",
            "text",
            "Cooked, Raw Groceries, Canned...",
          ),
          detailField(
            "dietaryType",
            "Dietary Type",
            "text",
            "Vegetarian, Non-Vegetarian, Vegan...",
          ),
          detailField("preparationAt", "Preparation Date & Time", "datetime-local"),
          detailField("bestBeforeAt", "Expiry / Best Before", "datetime-local"),
          detailField(
            "storageCondition",
            "Storage Requirement",
            "text",
            "Refrigerated, Room Temperature...",
          ),
          detailField("pickupDeadline", "Recommended Pickup Deadline", "datetime-local"),
        ];
      case "CLOTHES":
        return [
          detailField(
            "category",
            "Clothing Category",
            "text",
            "Men, Women, Kids, Winter wear...",
          ),
          detailField(
            "condition",
            "Condition",
            "text",
            "Brand New, Gently Used, Good...",
          ),
          detailField("sizeRange", "Size Range", "text", "S, M, L, XL, Mixed sizes..."),
        ];
      case "MEDICINES":
        return [
          detailField(
            "medicineName",
            "Medicine / Drug Name",
            "text",
            "e.g. Paracetamol, First-Aid kits",
          ),
          detailField("expiryDate", "Expiry Date", "date"),
          detailField(
            "packagingCondition",
            "Packaging Condition",
            "text",
            "Sealed strip, Unopened box...",
          ),
          detailField(
            "storageRequirement",
            "Storage Requirement",
            "text",
            "Cool dry place, Below 25°C...",
          ),
        ];
      case "BOOKS":
        return [
          detailField(
            "category",
            "Subject / Category",
            "text",
            "Textbooks, Novels, Children's books...",
          ),
          detailField("language", "Language", "text", "English, Hindi, Regional..."),
          detailField(
            "condition",
            "Condition",
            "text",
            "Good, New, Lightly highlighted...",
          ),
          detailField(
            "ageGradeLevel",
            "Target Age / Grade Level",
            "text",
            "Grades 1-5, High School, All ages...",
          ),
        ];
      case "ELECTRONICS":
        return [
          detailField(
            "deviceType",
            "Device Type",
            "text",
            "Laptop, Tablet, Mobile, Fan, Heater...",
          ),
          detailField(
            "brandModel",
            "Brand / Model",
            "text",
            "e.g. HP Pavilion, Samsung Galaxy",
          ),
          detailField(
            "workingCondition",
            "Working Condition",
            "text",
            "Fully Working, Needs minor battery fix...",
          ),
        ];
      default:
        return [
          detailField(
            "itemSpecifics",
            "Item Details",
            "text",
            "Specific features, size, or material",
          ),
          detailField("condition", "Condition", "text", "New, Used, Refurbished..."),
        ];
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">
          Step 2: {DONATION_TYPE_LABELS[draft.donationType]} Details
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Provide specific details for this category so NGOs can match them to the right
          beneficiaries.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">{renderCategoryFields()}</div>
    </div>
  );
}
