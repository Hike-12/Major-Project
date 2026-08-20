"use client";

import React, { useState, useRef } from "react";
import {
  IconX,
  IconUpload,
  IconFile,
  IconLoader,
  IconCheck,
  IconAlertCircle,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface NgoResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  isRejected: boolean;
  ngo: {
    id: string;
    name: string;
    description?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
}

export function NgoResubmitModal({
  isOpen,
  onClose,
  isRejected,
  ngo,
}: NgoResubmitModalProps): React.JSX.Element | null {
  const { refetch } = useAuth();

  const [name, setName] = useState(ngo.name || "");
  const [description, setDescription] = useState(ngo.description || "");
  const [contactEmail, setContactEmail] = useState(ngo.email || "");
  const [contactPhone, setContactPhone] = useState(ngo.phone || "");
  const [address, setAddress] = useState(ngo.address || "");
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setErrorMsg("Please upload a PDF, JPG, or PNG document.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("File size exceeds 5 MB.");
      return;
    }

    setProofFile(file);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg("NGO name is required.");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("ngoId", ngo.id);
      formData.append("name", name.trim());
      formData.append("description", description.trim());
      formData.append("contactEmail", contactEmail.trim());
      formData.append("contactPhone", contactPhone.trim());
      formData.append("address", address.trim());
      if (proofFile) {
        formData.append("proof", proofFile);
      }

      const res = await fetch("/api/ngos/resubmit", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Resubmission failed.");
      }

      toast.success(
        isRejected
          ? "Verification details resubmitted. Your NGO is now back in PENDING review."
          : "Organization details updated successfully.",
      );

      await refetch();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update details.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-md border border-border bg-card p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-4 mb-5">
          <div>
            <h2
              id="modal-title"
              className="font-heading text-lg font-bold text-foreground"
            >
              {isRejected ? "Resubmit NGO Verification" : "Edit Organization Details"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isRejected
                ? "Update your organization info or proof document to submit for re-review."
                : "Update your submitted NGO details while under review."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close dialog"
          >
            <IconX size={18} />
          </button>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive mb-4"
          >
            <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="editNgoName"
              className="font-heading text-xs font-medium text-foreground"
            >
              NGO Name <span className="text-destructive">*</span>
            </label>
            <input
              id="editNgoName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="editDescription"
              className="font-heading text-xs font-medium text-foreground"
            >
              Description
            </label>
            <textarea
              id="editDescription"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-border bg-card p-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="editEmail"
                className="font-heading text-xs font-medium text-foreground"
              >
                Contact Email
              </label>
              <input
                id="editEmail"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="editPhone"
                className="font-heading text-xs font-medium text-foreground"
              >
                Contact Phone
              </label>
              <input
                id="editPhone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="editAddress"
              className="font-heading text-xs font-medium text-foreground"
            >
              Address
            </label>
            <input
              id="editAddress"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          {/* Proof Document Upload */}
          <div className="flex flex-col gap-1.5 pt-2 border-t border-border/60">
            <label className="font-heading text-xs font-medium text-foreground">
              {isRejected
                ? "Upload Updated Proof Document (PDF, JPG, PNG)"
                : "Replace Proof Document (Optional)"}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              className="hidden"
            />

            {!proofFile ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/20 p-3 text-xs text-muted-foreground hover:bg-muted/40 transition-colors"
              >
                <IconUpload size={16} />
                <span>Click to select new file (Max 5 MB)</span>
              </button>
            ) : (
              <div className="flex items-center justify-between rounded-md border border-border bg-muted/10 p-2.5">
                <div className="flex items-center gap-2 text-xs truncate">
                  <IconFile size={16} className="text-primary shrink-0" />
                  <span className="truncate">{proofFile.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setProofFile(null)}
                  className="p-1 text-muted-foreground hover:text-foreground"
                >
                  <IconX size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-end gap-3 border-t border-border pt-4">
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
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <IconLoader size={16} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <IconCheck size={16} />
                  <span>{isRejected ? "Resubmit for Review" : "Save Changes"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
