"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  IconX,
  IconUserPlus,
  IconLoader,
  IconCheck,
  IconAlertCircle,
  IconSearch,
  IconMapPin,
  IconUserExclamation,
  IconArrowRight,
  IconPhone,
  IconCalendar,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import type { BeneficiaryRow, DuplicateMatch } from "@/lib/services/beneficiary.service";

interface RegisterBeneficiaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (created: BeneficiaryRow) => void;
  onSelectExisting?: (existing: BeneficiaryRow) => void;
}

interface LocationSuggestion {
  id: string;
  displayName: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

export function RegisterBeneficiaryModal({
  isOpen,
  onClose,
  onSuccess,
  onSelectExisting,
}: RegisterBeneficiaryModalProps): React.JSX.Element | null {
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [householdSize, setHouseholdSize] = useState<number>(1);
  const [notes, setNotes] = useState("");

  // Location search state
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Submission & Duplicate Warning State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [potentialMatches, setPotentialMatches] = useState<DuplicateMatch[] | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Location lookup effect
  useEffect(() => {
    if (searchQuery.trim().length < 3) return;

    const timer = setTimeout(async () => {
      setIsSearchingLocation(true);
      try {
        const res = await fetch(`/api/locations/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const json = await res.json();
          setSuggestions(json.data || []);
          setShowDropdown(true);
        }
      } catch {
        // Silent catch
      } finally {
        setIsSearchingLocation(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const selectLocation = (loc: LocationSuggestion) => {
    setAddress(loc.displayName);
    setCity(loc.city);
    setState(loc.state);
    setCountry(loc.country);
    setLatitude(loc.latitude);
    setLongitude(loc.longitude);
    setShowDropdown(false);
    setSearchQuery("");
  };

  const handleResetForm = () => {
    setFullName("");
    setDateOfBirth("");
    setGender("");
    setPhone("");
    setAddress("");
    setCity("");
    setState("");
    setCountry("");
    setLatitude(null);
    setLongitude(null);
    setHouseholdSize(1);
    setNotes("");
    setPotentialMatches(null);
    setErrorMsg(null);
  };

  const submitPayload = async (overrideDuplicate = false) => {
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Beneficiary full name is required.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/ngo/beneficiaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dateOfBirth: dateOfBirth || null,
          gender: gender || null,
          phone: phone.trim() || null,
          address: address.trim() || null,
          city: city.trim() || null,
          state: state.trim() || null,
          country: country.trim() || null,
          latitude,
          longitude,
          householdSize: Number(householdSize) || 1,
          notes: notes.trim() || null,
          overrideDuplicate,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to register beneficiary.");
      }

      if (json.data?.duplicateDetected && !overrideDuplicate) {
        setPotentialMatches(json.data.potentialMatches);
        toast.info("Potential duplicate beneficiary detected. Please review before proceeding.");
        return;
      }

      toast.success(`Beneficiary ${fullName.trim()} registered successfully!`);
      handleResetForm();
      onSuccess(json.data.beneficiary);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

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
              <h2 id="register-beneficiary-title" className="font-heading text-lg font-bold text-foreground">
                {potentialMatches ? "Review Potential Duplicate" : "Register Beneficiary"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {potentialMatches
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

        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive mb-4"
          >
            <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {/* 1. DUPLICATE REVIEW SCREEN */}
        {potentialMatches && potentialMatches.length > 0 ? (
          <div className="flex flex-col gap-5">
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-3">
              <IconUserExclamation size={22} className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                <span className="font-heading font-bold text-sm block mb-1">
                  Potential Duplicate Detected ({potentialMatches.length})
                </span>
                <p className="leading-relaxed">
                  An existing beneficiary in your organization shares similar identifying details with <strong>{fullName}</strong>.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                Existing Matching Record(s):
              </span>

              {potentialMatches.map((match) => (
                <div
                  key={match.beneficiary.id}
                  className="rounded-md border border-border bg-muted/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <strong className="text-foreground text-sm font-bold">
                        {match.beneficiary.full_name}
                      </strong>
                      <span className="rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                        {match.matchReason.replace(/_/g, " ")}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">{match.matchDescription}</p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                      {match.beneficiary.phone ? (
                        <span className="flex items-center gap-1">
                          <IconPhone size={13} /> {match.beneficiary.phone}
                        </span>
                      ) : null}
                      {match.beneficiary.date_of_birth ? (
                        <span className="flex items-center gap-1">
                          <IconCalendar size={13} /> DOB: {match.beneficiary.date_of_birth}
                        </span>
                      ) : null}
                      {match.beneficiary.city ? (
                        <span className="flex items-center gap-1">
                          <IconMapPin size={13} /> {match.beneficiary.city}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {onSelectExisting ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectExisting(match.beneficiary);
                        onClose();
                      }}
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <span>Use Existing</span>
                      <IconArrowRight size={14} />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setPotentialMatches(null)}
                className="h-10 w-full sm:w-auto rounded-md border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-muted"
              >
                Go Back &amp; Edit Info
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitPayload(true)}
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-foreground px-5 text-xs font-semibold text-background hover:bg-foreground/90 disabled:opacity-60 transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <IconLoader size={16} className="animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <IconCheck size={16} />
                    <span>Create New Beneficiary Anyway</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* 2. REGISTRATION FORM */
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPayload(false);
            }}
            className="flex flex-col gap-4"
          >
            {/* Full Name */}
            <div className="flex flex-col gap-1">
              <label htmlFor="beneName" className="font-heading text-xs font-medium text-foreground">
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
                <label htmlFor="beneDob" className="font-heading text-xs font-medium text-foreground">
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
                <label htmlFor="beneGender" className="font-heading text-xs font-medium text-foreground">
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

            {/* Phone Number & Household Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="benePhone" className="font-heading text-xs font-medium text-foreground">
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
                <label htmlFor="beneHousehold" className="font-heading text-xs font-medium text-foreground">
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

            {/* Location & OpenStreetMap Search */}
            <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
              <label htmlFor="beneLocationSearch" className="font-heading text-xs font-medium text-foreground flex items-center justify-between">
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

                {showDropdown && suggestions.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full rounded-md border border-border bg-card p-1 shadow-lg max-h-48 overflow-y-auto">
                    {suggestions.map((loc) => (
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
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="beneAddress" className="font-heading text-xs font-medium text-muted-foreground">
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
              <label htmlFor="beneNotes" className="font-heading text-xs font-medium text-foreground">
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
        )}
      </div>
    </div>
  );
}
