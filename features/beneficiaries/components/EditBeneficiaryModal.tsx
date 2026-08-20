"use client";

import React, { useState } from "react";
import {
  IconX,
  IconEdit,
  IconLoader,
  IconCheck,
  IconAlertCircle,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import type { BeneficiaryRow } from "@/features/beneficiaries/services/beneficiary.service";

interface EditBeneficiaryModalProps {
  beneficiary: BeneficiaryRow | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (updated: BeneficiaryRow) => void;
}

interface EditFormProps {
  beneficiary: BeneficiaryRow;
  onClose: () => void;
  onSaved: (updated: BeneficiaryRow) => void;
}

function EditBeneficiaryForm({
  beneficiary,
  onClose,
  onSaved,
}: EditFormProps): React.JSX.Element {
  const [fullName, setFullName] = useState(beneficiary.full_name || "");
  const [dateOfBirth, setDateOfBirth] = useState(beneficiary.date_of_birth || "");
  const [gender, setGender] = useState(beneficiary.gender || "");
  const [phone, setPhone] = useState(beneficiary.phone || "");
  const [address, setAddress] = useState(beneficiary.address || "");
  const [householdSize, setHouseholdSize] = useState<number>(
    beneficiary.household_size || 1,
  );
  const [notes, setNotes] = useState(beneficiary.notes || "");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Beneficiary full name is required.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/ngo/beneficiaries/${beneficiary.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dateOfBirth: dateOfBirth || null,
          gender: gender || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          householdSize: Number(householdSize) || 1,
          notes: notes.trim() || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to update beneficiary.");
      }

      toast.success("Beneficiary updated successfully.");
      onSaved(json.data);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save changes.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive mb-4"
        >
          <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="editBeneName"
            className="font-heading text-xs font-medium text-foreground"
          >
            Full Name <span className="text-destructive">*</span>
          </label>
          <input
            id="editBeneName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="editBeneDob"
              className="font-heading text-xs font-medium text-foreground"
            >
              Date of Birth
            </label>
            <input
              id="editBeneDob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="editBeneGender"
              className="font-heading text-xs font-medium text-foreground"
            >
              Gender
            </label>
            <select
              id="editBeneGender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <option value="">Select Gender</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="editBenePhone"
              className="font-heading text-xs font-medium text-foreground"
            >
              Phone Number
            </label>
            <input
              id="editBenePhone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="editBeneHousehold"
              className="font-heading text-xs font-medium text-foreground"
            >
              Household Size
            </label>
            <input
              id="editBeneHousehold"
              type="number"
              min="1"
              max="50"
              value={householdSize}
              onChange={(e) => setHouseholdSize(parseInt(e.target.value, 10) || 1)}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="editBeneAddress"
            className="font-heading text-xs font-medium text-foreground"
          >
            Address
          </label>
          <input
            id="editBeneAddress"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="editBeneNotes"
            className="font-heading text-xs font-medium text-foreground"
          >
            Notes
          </label>
          <textarea
            id="editBeneNotes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-md border border-border bg-card p-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring resize-none"
          />
        </div>

        <div className="mt-3 flex items-center justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 rounded-md border border-border px-4 text-xs font-medium text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? (
              <>
                <IconLoader size={16} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <IconCheck size={16} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}

export function EditBeneficiaryModal({
  beneficiary,
  isOpen,
  onClose,
  onSaved,
}: EditBeneficiaryModalProps): React.JSX.Element | null {
  if (!isOpen || !beneficiary) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-beneficiary-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-md border border-border bg-card p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconEdit size={18} aria-hidden />
            </div>
            <div>
              <h2
                id="edit-beneficiary-title"
                className="font-heading text-lg font-bold text-foreground"
              >
                Edit Beneficiary Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Update information without creating duplicate records.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close modal"
          >
            <IconX size={18} />
          </button>
        </div>

        <EditBeneficiaryForm
          key={beneficiary.id}
          beneficiary={beneficiary}
          onClose={onClose}
          onSaved={onSaved}
        />
      </div>
    </div>
  );
}
