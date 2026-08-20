"use client";

import React from "react";
import { IconX, IconUserPlus, IconAlertCircle } from "@tabler/icons-react";
import type { BeneficiaryRow } from "@/features/beneficiaries/services/beneficiary.service";
import { useRegisterBeneficiary } from "@/features/beneficiaries/hooks/useRegisterBeneficiary";
import { BeneficiaryRegistrationForm } from "./BeneficiaryRegistrationForm";
import { DuplicateWarningPanel } from "./DuplicateWarningPanel";

interface RegisterBeneficiaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (created: BeneficiaryRow) => void;
  onSelectExisting?: (existing: BeneficiaryRow) => void;
}

export function RegisterBeneficiaryModal({
  isOpen,
  onClose,
  onSuccess,
  onSelectExisting,
}: RegisterBeneficiaryModalProps): React.JSX.Element | null {
  const { state, actions } = useRegisterBeneficiary(onSuccess, onClose);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-beneficiary-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-xl rounded-md border border-border bg-card p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconUserPlus size={20} aria-hidden />
            </div>
            <div>
              <h2
                id="register-beneficiary-title"
                className="font-heading text-lg font-bold text-foreground"
              >
                {state.potentialMatches
                  ? "Review Potential Duplicate"
                  : "Register Beneficiary"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {state.potentialMatches
                  ? "A matching beneficiary profile was found in your organization."
                  : "Add an individual or family for future food relief assistance."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Close dialog"
          >
            <IconX size={18} />
          </button>
        </div>

        {state.errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive mb-4"
          >
            <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{state.errorMsg}</span>
          </div>
        ) : null}

        {state.potentialMatches && state.potentialMatches.length > 0 ? (
          <DuplicateWarningPanel
            potentialMatches={state.potentialMatches}
            fullName={state.fullName}
            isSubmitting={state.isSubmitting}
            onGoBack={actions.clearPotentialMatches}
            onConfirmCreate={() => actions.submitPayload(true)}
            onSelectExisting={onSelectExisting}
            onClose={onClose}
          />
        ) : (
          <BeneficiaryRegistrationForm
            state={state}
            actions={actions}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
}
