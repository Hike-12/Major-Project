"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  IconUser,
  IconBuildingCommunity,
  IconFileText,
  IconCheck,
  IconArrowLeft,
  IconArrowRight,
  IconAlertCircle,
  IconLoader,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";
import { StepAccount } from "./onboarding/StepAccount";
import { StepNgoDetails, type LocationSuggestion } from "./onboarding/StepNgoDetails";
import { StepProofUpload } from "./onboarding/StepProofUpload";
import { StepReview } from "./onboarding/StepReview";

export function NgoOnboardingWizard(): React.JSX.Element {
  const router = useRouter();
  const { user: authUser, refetch: refetchAuth } = useAuth();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Account
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(authUser?.email || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Step 2: NGO Details
  const [ngoName, setNgoName] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState(authUser?.email || "");
  const [contactPhone, setContactPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // Location search state
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Step 3: Proof Document
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle outside clicks for location dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live OpenStreetMap Geocoding Search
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setFileError("Please upload a PDF, JPG, or PNG document.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError("File size exceeds 5 MB. Please upload a smaller file.");
      return;
    }

    setProofFile(file);
    toast.success(`File selected: ${file.name}`);
  };

  const validateStep1 = (): boolean => {
    setErrorMsg(null);
    if (authUser) return true;
    if (!fullName.trim()) {
      setErrorMsg("Full name is required.");
      return false;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg("A valid email address is required.");
      return false;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return false;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setErrorMsg(null);
    if (!ngoName.trim()) {
      setErrorMsg("Organization name is required.");
      return false;
    }
    if (!description.trim()) {
      setErrorMsg("A brief description of your NGO is required.");
      return false;
    }
    if (!contactEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setErrorMsg("A valid contact email is required.");
      return false;
    }
    if (!contactPhone.trim()) {
      setErrorMsg("A contact phone number is required.");
      return false;
    }
    if (!address.trim()) {
      setErrorMsg("NGO physical address is required.");
      return false;
    }
    return true;
  };

  const validateStep3 = (): boolean => {
    setErrorMsg(null);
    if (!proofFile) {
      setErrorMsg("Please upload an official registration or recognition document.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    if (currentStep === 3 && !validateStep3()) return;
    setCurrentStep((prev) => Math.min(prev + 1, 4));
  };

  const handleBack = () => {
    setErrorMsg(null);
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmitRegistration = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      if (!authUser) {
        formData.append("fullName", fullName.trim());
        formData.append("email", email.trim());
        formData.append("password", password);
      }

      formData.append("name", ngoName.trim());
      formData.append("description", description.trim());
      formData.append("contactEmail", contactEmail.trim());
      formData.append("contactPhone", contactPhone.trim());
      formData.append("address", address.trim());
      if (city) formData.append("city", city.trim());
      if (state) formData.append("state", state.trim());
      if (country) formData.append("country", country.trim());
      if (latitude !== null) formData.append("latitude", String(latitude));
      if (longitude !== null) formData.append("longitude", String(longitude));
      if (proofFile) formData.append("proof", proofFile);

      const res = await fetch("/api/ngos/register", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.error?.message || "Registration failed. Please check your information.",
        );
      }

      if (!authUser && email && password) {
        const supabase = createClient();
        await supabase.auth.signInWithPassword({ email, password });
      }

      await refetchAuth();
      toast.success("NGO registration submitted successfully!");
      router.push("/pending-verification");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit registration.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { num: 1, title: "Account", icon: IconUser },
    { num: 2, title: "NGO Details", icon: IconBuildingCommunity },
    { num: 3, title: "Verification Proof", icon: IconFileText },
    { num: 4, title: "Review & Submit", icon: IconCheck },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Steps Navigation Bar */}
      <div className="mb-8" aria-label="Onboarding Steps">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[2px] bg-border/80 -z-0" />
          {steps.map((s) => {
            const isCompleted = currentStep > s.num;
            const isCurrent = currentStep === s.num;
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="relative z-10 flex flex-col items-center gap-2 bg-background px-2"
              >
                <button
                  type="button"
                  disabled={s.num > currentStep}
                  onClick={() => s.num < currentStep && setCurrentStep(s.num)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex h-10 w-10 items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                    isCompleted
                      ? "bg-primary text-primary-foreground border-primary cursor-pointer"
                      : isCurrent
                        ? "bg-card text-primary border-primary ring-2 ring-primary/20 shadow-sm"
                        : "bg-card text-muted-foreground border-border cursor-not-allowed opacity-70"
                  }`}
                >
                  {isCompleted ? (
                    <IconCheck size={18} strokeWidth={2.5} />
                  ) : (
                    <Icon size={18} />
                  )}
                </button>
                <span
                  className={`hidden sm:block text-xs font-medium ${isCurrent ? "text-foreground font-semibold" : "text-muted-foreground"}`}
                >
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Card */}
      <div className="rounded-md border border-border bg-card p-6 sm:p-10 shadow-sm">
        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive mb-6"
          >
            <IconAlertCircle size={18} className="shrink-0 mt-0.5" />
            <p className="leading-snug">{errorMsg}</p>
          </div>
        ) : null}

        {currentStep === 1 && (
          <StepAccount
            authUser={authUser}
            fullName={fullName}
            setFullName={setFullName}
            email={email}
            setEmail={setEmail}
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
          />
        )}

        {currentStep === 2 && (
          <StepNgoDetails
            ngoName={ngoName}
            setNgoName={setNgoName}
            description={description}
            setDescription={setDescription}
            contactEmail={contactEmail}
            setContactEmail={setContactEmail}
            contactPhone={contactPhone}
            setContactPhone={setContactPhone}
            address={address}
            setAddress={setAddress}
            city={city}
            state={state}
            country={country}
            latitude={latitude}
            longitude={longitude}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            suggestions={suggestions}
            setSuggestions={setSuggestions}
            isSearchingLocation={isSearchingLocation}
            showDropdown={showDropdown}
            setShowDropdown={setShowDropdown}
            selectLocation={selectLocation}
            dropdownRef={dropdownRef}
          />
        )}

        {currentStep === 3 && (
          <StepProofUpload
            proofFile={proofFile}
            setProofFile={setProofFile}
            fileError={fileError}
            handleFileChange={handleFileChange}
            fileInputRef={fileInputRef}
          />
        )}

        {currentStep === 4 && (
          <StepReview
            authUser={authUser}
            fullName={fullName}
            email={email}
            ngoName={ngoName}
            description={description}
            contactEmail={contactEmail}
            contactPhone={contactPhone}
            address={address}
            city={city}
            state={state}
            country={country}
            proofFile={proofFile}
          />
        )}

        {/* Wizard Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
          {currentStep > 1 ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleBack}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              <IconArrowLeft size={18} />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              <span>Continue</span>
              <IconArrowRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitRegistration}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-7 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <IconLoader size={18} className="animate-spin" />
                  <span>Submitting Application...</span>
                </>
              ) : (
                <>
                  <IconCheck size={18} />
                  <span>Submit for Verification</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
