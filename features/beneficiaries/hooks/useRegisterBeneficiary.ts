"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type {
  BeneficiaryRow,
  DuplicateMatch,
} from "@/features/beneficiaries/services/beneficiary.service";

export interface LocationSuggestion {
  id: string;
  displayName: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface RegisterBeneficiaryActions {
  setFullName: (v: string) => void;
  setDateOfBirth: (v: string) => void;
  setGender: (v: string) => void;
  setPhone: (v: string) => void;
  setAddress: (v: string) => void;
  setHouseholdSize: (v: number) => void;
  setNotes: (v: string) => void;
  setSearchQuery: (v: string) => void;
  setShowDropdown: (v: boolean) => void;
  setSuggestions: (v: LocationSuggestion[]) => void;
  selectLocation: (loc: LocationSuggestion) => void;
  clearPotentialMatches: () => void;
  submitPayload: (overrideDuplicate?: boolean) => Promise<void>;
  resetForm: () => void;
}

export interface RegisterBeneficiaryState {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  householdSize: number;
  notes: string;
  searchQuery: string;
  suggestions: LocationSuggestion[];
  isSearchingLocation: boolean;
  showDropdown: boolean;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  isSubmitting: boolean;
  errorMsg: string | null;
  potentialMatches: DuplicateMatch[] | null;
}

export function useRegisterBeneficiary(
  onSuccess: (created: BeneficiaryRow) => void,
  onClose: () => void,
): { state: RegisterBeneficiaryState; actions: RegisterBeneficiaryActions } {
  const queryClient = useQueryClient();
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
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [potentialMatches, setPotentialMatches] = useState<DuplicateMatch[] | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 3) return;
    const timer = setTimeout(async () => {
      setIsSearchingLocation(true);
      try {
        const res = await fetch(
          `/api/locations/search?q=${encodeURIComponent(searchQuery)}`,
        );
        if (res.ok) {
          const json = await res.json();
          setSuggestions(json.data || []);
          setShowDropdown(true);
        }
      } catch {
        // Silent — location search is optional
      } finally {
        setIsSearchingLocation(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const selectLocation = useCallback((loc: LocationSuggestion) => {
    setAddress(loc.displayName);
    setCity(loc.city);
    setState(loc.state);
    setCountry(loc.country);
    setLatitude(loc.latitude);
    setLongitude(loc.longitude);
    setShowDropdown(false);
    setSearchQuery("");
  }, []);

  const resetForm = useCallback(() => {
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
    setSearchQuery("");
    setSuggestions([]);
  }, []);

  const submitPayload = useCallback(
    async (overrideDuplicate = false) => {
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
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error?.message || "Failed to register beneficiary.");
        }
        if (json.data?.duplicateDetected && !overrideDuplicate) {
          setPotentialMatches(json.data.potentialMatches);
          toast.info(
            "Potential duplicate beneficiary detected. Please review before proceeding.",
          );
          return;
        }
        toast.success(`Beneficiary ${fullName.trim()} registered successfully!`);
        queryClient.invalidateQueries({ queryKey: ["ngo-beneficiaries"] });
        queryClient.invalidateQueries({ queryKey: ["ngo-active-beneficiaries"] });
        queryClient.invalidateQueries({ queryKey: ["ngo-beneficiary-count"] });
        resetForm();
        onSuccess(json.data.beneficiary);
        onClose();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Registration failed.";
        setErrorMsg(msg);
        toast.error(msg);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      fullName,
      dateOfBirth,
      gender,
      phone,
      address,
      city,
      state,
      country,
      latitude,
      longitude,
      householdSize,
      notes,
      resetForm,
      onSuccess,
      onClose,
      queryClient,
    ],
  );

  return {
    state: {
      fullName,
      dateOfBirth,
      gender,
      phone,
      address,
      city,
      state,
      country,
      latitude,
      longitude,
      householdSize,
      notes,
      searchQuery,
      suggestions,
      isSearchingLocation,
      showDropdown,
      dropdownRef,
      isSubmitting,
      errorMsg,
      potentialMatches,
    },
    actions: {
      setFullName,
      setDateOfBirth,
      setGender,
      setPhone,
      setAddress,
      setHouseholdSize,
      setNotes,
      setSearchQuery,
      setShowDropdown,
      setSuggestions,
      selectLocation,
      clearPotentialMatches: () => setPotentialMatches(null),
      submitPayload,
      resetForm,
    },
  };
}
