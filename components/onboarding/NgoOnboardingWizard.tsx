"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  IconUser,
  IconBuildingCommunity,
  IconFileText,
  IconCheck,
  IconArrowLeft,
  IconArrowRight,
  IconUpload,
  IconMapPin,
  IconSearch,
  IconAlertCircle,
  IconLoader,
  IconFile,
  IconX,
  IconEye,
  IconEyeOff,
} from "@tabler/icons-react";
import { useAuth } from "@/lib/auth/use-auth";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";

interface LocationSuggestion {
  id: string;
  displayName: string;
  name: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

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
    if (searchQuery.trim().length < 3) {
      return;
    }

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
        // Silent catch for search failures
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

  // Step Validations
  const validateStep1 = (): boolean => {
    setErrorMsg(null);
    if (authUser) return true; // already signed in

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
        throw new Error(json.error?.message || "Registration failed. Please check your information.");
      }

      // If we registered as a new user, log in to set the browser session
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
      {/* Step Navigation Bar */}
      <div className="mb-8" aria-label="Onboarding Steps">
        <div className="flex items-center justify-between relative">
          {/* Connector Line */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[2px] bg-border/80 -z-0" />

          {steps.map((s) => {
            const isCompleted = currentStep > s.num;
            const isCurrent = currentStep === s.num;
            const Icon = s.icon;

            return (
              <div key={s.num} className="relative z-10 flex flex-col items-center gap-2 bg-background px-2">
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
                  {isCompleted ? <IconCheck size={18} strokeWidth={2.5} aria-hidden /> : <Icon size={18} aria-hidden />}
                </button>
                <span className={`hidden sm:block text-xs font-medium ${isCurrent ? "text-foreground font-semibold" : "text-muted-foreground"}`}>
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Form Container */}
      <div className="rounded-md border border-border bg-card p-6 sm:p-10 shadow-sm">
        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-md border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive mb-6"
          >
            <IconAlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
            <p className="leading-snug">{errorMsg}</p>
          </div>
        ) : null}

        {/* STEP 1: ACCOUNT */}
        {currentStep === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                {authUser ? "Your Account" : "Create your NGO Admin account"}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {authUser
                  ? "You are currently signed in. You will become the primary NGO Admin for this organization."
                  : "As the registrant, you will receive full administrative control over this NGO."}
              </p>
            </div>

            {authUser ? (
              <div className="rounded-md border border-border/80 bg-muted/30 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary font-bold">
                    <IconUser size={20} />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-primary block uppercase">Signed In As</span>
                    <span className="text-sm font-medium text-foreground">{authUser.email}</span>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground bg-card px-2.5 py-1 rounded border border-border">
                  Active User
                </span>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fullName" className="font-heading text-sm font-medium text-foreground">
                    Your full name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="email" className="font-heading text-sm font-medium text-foreground">
                    Your email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@organization.org"
                    className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="password" className="font-heading text-sm font-medium text-foreground">
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-11 w-full rounded-md border border-border bg-card pl-3.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="confirmPassword" className="font-heading text-sm font-medium text-foreground">
                      Confirm password
                    </label>
                    <input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 2: NGO DETAILS */}
        {currentStep === 2 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Organization Details
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Provide public details about your NGO for verification and coordination.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ngoName" className="font-heading text-sm font-medium text-foreground">
                NGO / Organization name <span className="text-destructive">*</span>
              </label>
              <input
                id="ngoName"
                type="text"
                value={ngoName}
                onChange={(e) => setNgoName(e.target.value)}
                placeholder="e.g. Mumbai Food Relief Foundation"
                className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="description" className="font-heading text-sm font-medium text-foreground">
                Organization mission / description <span className="text-destructive">*</span>
              </label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what your organization does and communities served..."
                className="w-full rounded-md border border-border bg-card p-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring resize-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="contactEmail" className="font-heading text-sm font-medium text-foreground">
                  Official contact email <span className="text-destructive">*</span>
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="contact@organization.org"
                  className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contactPhone" className="font-heading text-sm font-medium text-foreground">
                  Contact phone <span className="text-destructive">*</span>
                </label>
                <input
                  id="contactPhone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
            </div>

            {/* Location & OpenStreetMap Search */}
            <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
              <label htmlFor="locationSearch" className="font-heading text-sm font-medium text-foreground flex items-center justify-between">
                <span>Find Location via OpenStreetMap</span>
                {latitude && longitude ? (
                  <span className="text-xs text-primary font-normal">Coordinates Captured ✓</span>
                ) : null}
              </label>

              <div className="relative" ref={dropdownRef}>
                <div className="relative flex items-center">
                  <div className="pointer-events-none absolute left-3.5 text-muted-foreground">
                    <IconSearch size={18} aria-hidden />
                  </div>
                  <input
                    id="locationSearch"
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
                    placeholder="Search city, area, or pincode..."
                    className="h-11 w-full rounded-md border border-border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                  />
                  {isSearchingLocation ? (
                    <div className="absolute right-3.5">
                      <IconLoader size={18} className="animate-spin text-muted-foreground" />
                    </div>
                  ) : null}
                </div>

                {/* Dropdown Suggestions */}
                {showDropdown && suggestions.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full rounded-md border border-border bg-card p-1 shadow-lg max-h-56 overflow-y-auto">
                    {suggestions.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => selectLocation(loc)}
                        className="flex w-full items-start gap-2.5 rounded px-3 py-2 text-left text-xs hover:bg-muted transition-colors text-foreground"
                      >
                        <IconMapPin size={16} className="text-primary shrink-0 mt-0.5" />
                        <span className="leading-snug">{loc.displayName}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5 mt-2">
                <label htmlFor="address" className="font-heading text-xs font-medium text-muted-foreground">
                  Full physical address <span className="text-destructive">*</span>
                </label>
                <input
                  id="address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Building, Landmark, City"
                  className="h-11 w-full rounded-md border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: VERIFICATION PROOF */}
        {currentStep === 3 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Official Verification Document
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Upload an official certificate or government registration document establishing your NGO status.
              </p>
            </div>

            <div className="rounded-md border border-border/80 bg-muted/30 p-4 text-xs text-muted-foreground leading-relaxed">
              <span className="font-heading font-semibold text-foreground block mb-1">
                Acceptable documents include:
              </span>
              <ul className="list-disc list-inside space-y-1 pl-1">
                <li>NGO Registration Certificate / Trust Deed</li>
                <li>Societies Registration Act Certificate</li>
                <li>Section 8 Company Incorporation Document</li>
                <li>Official Government Recognition / Darpan Certificate</li>
              </ul>
            </div>

            {/* File Upload Box */}
            <div className="mt-2 flex flex-col gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="hidden"
                id="proofFileInput"
              />

              {!proofFile ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-border hover:border-primary/60 bg-muted/10 p-8 text-center cursor-pointer transition-colors"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <IconUpload size={24} aria-hidden />
                  </div>
                  <div>
                    <span className="font-heading text-sm font-semibold text-foreground">
                      Click to upload document
                    </span>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      PDF, JPG, or PNG (up to 5 MB)
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-md border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <IconFile size={22} aria-hidden />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-heading text-sm font-semibold text-foreground truncate max-w-xs sm:max-w-md">
                        {proofFile.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {(proofFile.size / (1024 * 1024)).toFixed(2)} MB • {proofFile.type || "Document"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProofFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    aria-label="Remove document"
                  >
                    <IconX size={16} />
                  </button>
                </div>
              )}

              {fileError ? <p className="text-xs text-destructive">{fileError}</p> : null}
            </div>
          </div>
        )}

        {/* STEP 4: REVIEW & SUBMIT */}
        {currentStep === 4 && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Review &amp; Submit Registration
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Please double-check your information before submitting for Platform Admin review.
              </p>
            </div>

            {/* Review Sections */}
            <div className="flex flex-col gap-4">
              {/* Account Box */}
              <div className="rounded-md border border-border bg-muted/20 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-heading text-xs font-bold text-foreground uppercase tracking-wider">
                    Admin Account
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs text-primary hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="text-sm space-y-1">
                  <p className="text-foreground font-medium">{fullName || authUser?.email}</p>
                  <p className="text-xs text-muted-foreground">{email || authUser?.email}</p>
                </div>
              </div>

              {/* NGO Box */}
              <div className="rounded-md border border-border bg-muted/20 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-heading text-xs font-bold text-foreground uppercase tracking-wider">
                    Organization Details
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-xs text-primary hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="text-sm space-y-1.5">
                  <p className="font-bold text-foreground text-base">{ngoName}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
                  <div className="pt-2 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2 text-muted-foreground border-t border-border/40">
                    <p><strong>Email:</strong> {contactEmail}</p>
                    <p><strong>Phone:</strong> {contactPhone}</p>
                    <p className="sm:col-span-2"><strong>Address:</strong> {address}</p>
                    {latitude && longitude ? (
                      <p className="sm:col-span-2 text-primary">
                        <strong>Coordinates:</strong> {latitude.toFixed(4)}, {longitude.toFixed(4)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Document Box */}
              <div className="rounded-md border border-border bg-muted/20 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-heading text-xs font-bold text-foreground uppercase tracking-wider">
                    Proof Document
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="text-xs text-primary hover:underline"
                  >
                    Change
                  </button>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <IconFileText size={18} className="text-primary shrink-0" />
                  <span className="font-medium truncate">{proofFile?.name}</span>
                  <span className="text-xs text-muted-foreground">
                    ({proofFile ? (proofFile.size / (1024 * 1024)).toFixed(2) : 0} MB)
                  </span>
                </div>
              </div>
            </div>

            {/* Submission Disclaimer */}
            <div className="rounded-md border border-primary/20 bg-primary/5 p-4 text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground block mb-1">
                Next Steps after submission:
              </span>
              Your registration will be sent to the Platform Admin queue in <strong>PENDING</strong> status. Once verified, you will be granted access to the NGO workspace.
            </div>
          </div>
        )}

        {/* Step Actions (Back / Next / Submit) */}
        <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
          {currentStep > 1 ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleBack}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-ring"
            >
              <IconArrowLeft size={16} aria-hidden />
              Back
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </Link>
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span>Continue</span>
              <IconArrowRight size={16} aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitRegistration}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <IconLoader size={18} className="animate-spin" aria-hidden />
                  <span>Submitting Registration...</span>
                </>
              ) : (
                <>
                  <span>Submit NGO Registration</span>
                  <IconCheck size={18} aria-hidden />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
