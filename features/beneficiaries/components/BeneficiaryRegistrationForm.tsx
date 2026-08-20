"use client";

import React from "react";
import { IconLoader, IconCheck, IconSearch, IconMapPin } from "@tabler/icons-react";
import type {
  LocationSuggestion,
  RegisterBeneficiaryState,
  RegisterBeneficiaryActions,
} from "@/features/beneficiaries/hooks/useRegisterBeneficiary";

interface BeneficiaryRegistrationFormProps {
  state: RegisterBeneficiaryState;
  actions: RegisterBeneficiaryActions;
  onClose: () => void;
}

export function BeneficiaryRegistrationForm({
  state,
  actions,
  onClose,
}: BeneficiaryRegistrationFormProps): React.JSX.Element {
  const {
    fullName,
    dateOfBirth,
    gender,
    phone,
    householdSize,
    notes,
    address,
    searchQuery,
    suggestions,
    isSearchingLocation,
    showDropdown,
    dropdownRef,
    isSubmitting,
    latitude,
    longitude,
  } = state;

  const {
    setFullName,
    setDateOfBirth,
    setGender,
    setPhone,
    setHouseholdSize,
    setNotes,
    setAddress,
    setSearchQuery,
    setShowDropdown,
    setSuggestions,
    selectLocation,
    submitPayload,
  } = actions;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitPayload(false);
      }}
      className="flex flex-col gap-4"
    >
      {/* Full Name */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="beneName"
          className="font-heading text-xs font-medium text-foreground"
        >
          Full Name <span className="text-destructive">*</span>
        </label>
        <input
          id="beneName"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Ramesh Kumar"
          required
          autoFocus
          className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
      </div>

      {/* Date of Birth & Gender */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="beneDob"
            className="font-heading text-xs font-medium text-foreground"
          >
            Date of Birth / Age Info
          </label>
          <input
            id="beneDob"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="beneGender"
            className="font-heading text-xs font-medium text-foreground"
          >
            Gender
          </label>
          <select
            id="beneGender"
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

      {/* Phone & Household Size */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="benePhone"
            className="font-heading text-xs font-medium text-foreground"
          >
            Contact Phone Number
          </label>
          <input
            id="benePhone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="beneHousehold"
            className="font-heading text-xs font-medium text-foreground"
          >
            Household / Family Size
          </label>
          <input
            id="beneHousehold"
            type="number"
            min="1"
            max="50"
            value={householdSize}
            onChange={(e) => setHouseholdSize(parseInt(e.target.value, 10) || 1)}
            className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>
      </div>

      {/* Location Search */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
        <label
          htmlFor="beneLocationSearch"
          className="font-heading text-xs font-medium text-foreground flex items-center justify-between"
        >
          <span>Location Search (OpenStreetMap)</span>
          {latitude && longitude ? (
            <span className="text-[11px] text-primary font-normal">Geo-tagged ✓</span>
          ) : null}
        </label>

        <div className="relative" ref={dropdownRef}>
          <div className="relative flex items-center">
            <div className="pointer-events-none absolute left-3 text-muted-foreground">
              <IconSearch size={16} aria-hidden />
            </div>
            <input
              id="beneLocationSearch"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (val.trim().length < 3) {
                  setSuggestions([]);
                  setShowDropdown(false);
                }
              }}
              placeholder="Search colony, area, or city..."
              className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
            />
            {isSearchingLocation ? (
              <div className="absolute right-3">
                <IconLoader size={16} className="animate-spin text-muted-foreground" />
              </div>
            ) : null}
          </div>

          {showDropdown && suggestions.length > 0 ? (
            <div className="absolute z-20 mt-1 w-full rounded-md border border-border bg-card p-1 shadow-lg max-h-48 overflow-y-auto">
              {suggestions.map((loc: LocationSuggestion) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => selectLocation(loc)}
                  className="flex w-full items-start gap-2 rounded px-2.5 py-1.5 text-left text-xs hover:bg-muted text-foreground"
                >
                  <IconMapPin size={14} className="text-primary shrink-0 mt-0.5" />
                  <span className="leading-snug">{loc.displayName}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="beneAddress"
            className="font-heading text-xs font-medium text-muted-foreground"
          >
            Address Details
          </label>
          <input
            id="beneAddress"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, Room/Door, Slum/Settlement"
            className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>
      </div>

      {/* Notes */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="beneNotes"
          className="font-heading text-xs font-medium text-foreground"
        >
          Assistance Notes / Vulnerabilities
        </label>
        <textarea
          id="beneNotes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Special dietary needs, elderly family members, urgency..."
          className="w-full rounded-md border border-border bg-card p-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring resize-none"
        />
      </div>

      {/* Actions */}
      <div className="mt-2 flex items-center justify-end gap-3 border-t border-border pt-4">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          className="h-10 rounded-md border border-border px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <IconLoader size={16} className="animate-spin" />
              <span>Checking Duplicates...</span>
            </>
          ) : (
            <>
              <IconCheck size={16} />
              <span>Save Beneficiary</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
