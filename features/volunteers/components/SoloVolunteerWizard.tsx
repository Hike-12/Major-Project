"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBuildingCommunity,
  IconCheck,
  IconCircleCheck,
  IconHeartHandshake,
  IconMail,
  IconMapPin,
  IconPlus,
  IconPhone,
  IconSearch,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Select } from "@/components/ui/Select";
import { useVerifiedNgos } from "@/features/ngo/hooks/useVerifiedNgos";
import { useSubmitSoloApplication } from "@/features/volunteers/hooks/useSubmitSoloApplication";
import { SoloVolunteerApplicationSchema } from "@/features/volunteers/schemas/solo-application.schema";
import type { PublicNgoItem } from "@/features/ngo/services/public-ngo.service";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";

const STEPS = [
  "NGO",
  "Personal Details",
  "Background",
  "Skills & Interests",
  "Availability",
  "Review & Submit",
];
const SKILLS = [
  "Teaching",
  "Event Management",
  "Fundraising",
  "Social Media",
  "Photography",
  "Graphic Design",
  "Content Writing",
  "Technology / IT",
  "Healthcare",
  "Public Speaking",
  "Administration",
  "Field Work",
  "Community Work",
  "Research",
];
const INTERESTS = [
  "Education",
  "Environment",
  "Healthcare",
  "Child Welfare",
  "Women Empowerment",
  "Animal Welfare",
  "Elderly Care",
  "Community Development",
  "Disaster Relief",
  "Fundraising",
];
const LANGUAGES = [
  "English",
  "Hindi",
  "Marathi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Gujarati",
];
const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const TIMES = ["Morning", "Afternoon", "Evening", "Flexible"];

const validationMessages: Record<string, string> = {
  ngoId: "Please choose an NGO before continuing.",
  fullName: "Please enter your full name (2–100 characters).",
  email: "Please enter a valid email address.",
  phone: "Please enter a valid phone number with at least 7 characters.",
  city: "Please enter your city.",
  stateRegion: "Please enter your state or region.",
  country: "Please enter your country.",
  educationLevel: "Please select your highest education level.",
  occupation: "Please enter your current occupation.",
  languages: "Please select at least one language.",
  skills: "Please select at least one skill.",
  interests: "Please select at least one area of interest.",
  motivation: "Motivation must be at least 20 characters. Please tell us a little more.",
  preferredDays: "Please select at least one preferred day.",
  preferredTimes: "Please select at least one preferred time.",
  confirmsAccuracy: "Please confirm that your information is accurate.",
  agreesToGuidelines: "Please agree to follow the NGO’s volunteer guidelines.",
  understandsReview: "Please confirm that you understand the review process.",
};

const initialDraft: SoloApplicationDraft = {
  ngoId: "",
  fullName: "",
  email: "",
  phone: "",
  city: "",
  stateRegion: "",
  country: "",
  dateOfBirth: "",
  gender: "",
  profilePhotoPath: "",
  educationLevel: "Other",
  fieldOfStudy: "",
  institutionName: "",
  currentlyStudying: false,
  currentCourse: "",
  occupation: "",
  organizationName: "",
  yearsOfExperience: "",
  languages: [],
  certifications: [],
  previousVolunteering: false,
  previousOrganizationName: "",
  previousRole: "",
  previousDuration: "",
  previousResponsibilities: "",
  skills: [],
  interests: [],
  motivation: "",
  frequency: "Flexible",
  preferredDays: [],
  preferredTimes: [],
  volunteeringMode: "On-site",
  commitment: "Ongoing",
  durationValue: "1",
  durationUnit: "MONTHS",
  confirmsAccuracy: false,
  agreesToGuidelines: false,
  understandsReview: false,
};

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}): React.JSX.Element {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-foreground">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
      />
    </label>
  );
}

function ChoiceChips({
  items,
  selected,
  onToggle,
  limit,
}: {
  items: string[];
  selected: string[];
  onToggle: (item: string) => void;
  limit?: number;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onToggle(item)}
          disabled={
            !selected.includes(item) && limit !== undefined && selected.length >= limit
          }
          className={`rounded-md border px-3 py-2 text-xs font-medium transition ${selected.includes(item) ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:border-primary/50"}`}
        >
          {selected.includes(item) ? (
            <IconCheck size={14} className="mr-1 inline" />
          ) : null}
          {item}
        </button>
      ))}
    </div>
  );
}

function SectionTitle({
  title,
  detail,
}: {
  title: string;
  detail: string;
}): React.JSX.Element {
  return (
    <div>
      <h2 className="font-heading text-xl font-bold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

export function SoloVolunteerWizard(): React.JSX.Element {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<SoloApplicationDraft>({
    ...initialDraft,
    email: user?.email ?? "",
  });
  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const { data, isLoading, error, refetch } = useVerifiedNgos(search);
  const submitMutation = useSubmitSoloApplication();
  const selectedNgo = data?.ngos.find((ngo) => ngo.id === draft.ngoId);

  const update = <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ): void => setDraft((current) => ({ ...current, [key]: value }));
  const toggle = (
    key: "languages" | "skills" | "interests" | "preferredDays" | "preferredTimes",
    item: string,
  ): void =>
    update(
      key,
      draft[key].includes(item)
        ? draft[key].filter((value) => value !== item)
        : [...draft[key], item],
    );

  const next = (): void => {
    setErrorMessage(null);
    if (step === 0 && !draft.ngoId)
      return setErrorMessage("Choose an NGO before continuing.");
    if (step === 1) {
      if (!draft.fullName.trim() || draft.fullName.trim().length < 2)
        return setErrorMessage("Please enter your full name (at least 2 characters).");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!draft.email.trim() || !emailRegex.test(draft.email.trim()))
        return setErrorMessage("Please enter a valid email address.");
      if (!draft.phone.trim() || draft.phone.trim().length < 7)
        return setErrorMessage("Please enter a valid phone number.");
      if (!draft.city.trim() || !draft.stateRegion.trim() || !draft.country.trim())
        return setErrorMessage("Please complete your city, state/region, and country.");
    }
    if (step === 3 && (!draft.skills.length || !draft.interests.length))
      return setErrorMessage("Select at least one skill and one area of interest.");
    if (step === 4 && (!draft.preferredDays.length || !draft.preferredTimes.length))
      return setErrorMessage("Select your preferred days and times.");
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const submit = async (): Promise<void> => {
    setErrorMessage(null);
    const payload = {
      ...draft,
      yearsOfExperience: draft.yearsOfExperience
        ? Number(draft.yearsOfExperience)
        : undefined,
      certifications: draft.certifications.map((cert) => ({
        name: cert.name,
        issuingOrganization: cert.issuingOrganization,
        year: Number(cert.year),
      })),
      durationValue: draft.durationValue ? Number(draft.durationValue) : undefined,
    };
    const parsed = SoloVolunteerApplicationSchema.safeParse(payload);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path[0] ? String(issue.path[0]) : "";
      return setErrorMessage(
        validationMessages[field] ||
          issue?.message ||
          "Please complete all required fields.",
      );
    }
    try {
      await submitMutation.mutateAsync(parsed.data);
      setSubmitted(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to submit your application.",
      );
    }
  };

  if (submitted)
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-emerald-200 bg-card p-8 text-center shadow-xs sm:p-12">
        <IconCircleCheck className="mx-auto text-emerald-600" size={56} />
        <h1 className="mt-5 font-heading text-2xl font-bold text-foreground">
          Application Submitted Successfully
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your application has been sent to:
        </p>
        <p className="mt-1 text-lg font-bold text-foreground">{selectedNgo?.name}</p>
        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
          <IconShieldCheck size={17} /> Status: Pending NGO Approval
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          You will be notified when the NGO reviews your application.
        </p>
      </div>
    );

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700">
            <IconHeartHandshake size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              SOLO VOLUNTEER APPLICATION
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
              {step === 0 ? "Find an NGO to volunteer with" : "Become a volunteer"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === 0
                ? "Browse verified organizations and choose the one whose mission feels right for you."
                : "Tell an NGO how you would like to contribute. Your application will be reviewed before any volunteer relationship is created."}
            </p>
          </div>
          <Link
            href="/group-volunteer-onboarding"
            className="shrink-0 text-xs font-semibold text-primary hover:underline"
          >
            Apply as a group
          </Link>
        </div>
      </header>
      {step > 0 ? (
        <nav
          aria-label="Application progress"
          className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-4 sm:grid-cols-6"
        >
          {STEPS.map((name, index) => (
            <div
              key={name}
              className={`flex items-center gap-2 text-xs font-semibold ${index === step ? "text-primary" : index < step ? "text-emerald-700" : "text-muted-foreground"}`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${index < step ? "border-emerald-600 bg-emerald-600 text-white" : index === step ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
              >
                {index < step ? <IconCheck size={15} /> : index + 1}
              </span>
              <span className="hidden sm:inline">{name}</span>
            </div>
          ))}
        </nav>
      ) : null}
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <IconAlertCircle size={18} />
          {errorMessage}
        </div>
      ) : null}
      <section className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        {step === 0 ? (
          <NgoStep
            ngos={data?.ngos ?? []}
            selectedId={draft.ngoId}
            search={search}
            onSearch={setSearch}
            onSelect={(ngo) => {
              update("ngoId", ngo.id);
              setStep(1);
            }}
            isLoading={isLoading}
            error={error}
            retry={() => refetch()}
          />
        ) : null}
        {step === 1 ? <PersonalStep draft={draft} update={update} /> : null}
        {step === 2 ? (
          <BackgroundStep draft={draft} update={update} toggle={toggle} />
        ) : null}
        {step === 3 ? <SkillsStep draft={draft} update={update} toggle={toggle} /> : null}
        {step === 4 ? (
          <AvailabilityStep draft={draft} update={update} toggle={toggle} />
        ) : null}
        {step === 5 ? (
          <ReviewStep
            draft={draft}
            ngo={selectedNgo}
            update={update}
            onEdit={setStep}
            onSubmit={submit}
            submitting={submitMutation.isPending}
          />
        ) : null}
      </section>
      {step > 0 && step < 5 ? (
        <div className="flex justify-between">
          <button
            type="button"
            onClick={() => setStep((current) => current - 1)}
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground"
          >
            <IconArrowLeft size={17} /> Back
          </button>
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Continue <IconArrowRight size={17} />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function NgoStep({
  ngos,
  selectedId,
  search,
  onSearch,
  onSelect,
  isLoading,
  error,
  retry,
}: {
  ngos: PublicNgoItem[];
  selectedId: string;
  search: string;
  onSearch: (value: string) => void;
  onSelect: (ngo: PublicNgoItem) => void;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <SectionTitle
        title="Choose an NGO to volunteer with"
        detail="Select a verified organization. You can review its mission and location before continuing."
      />
      <label className="relative block">
        <span className="sr-only">Search NGOs</span>
        <IconSearch
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          size={18}
        />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search by NGO name, mission, or location"
          className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </label>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center justify-between rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          <span>Unable to load NGOs.</span>
          <button type="button" onClick={retry} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : ngos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          <IconBuildingCommunity className="mx-auto mb-3" size={36} />
          No verified NGOs match this search.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ngos.map((ngo) => (
            <article
              key={ngo.id}
              className={`flex flex-col rounded-xl border bg-card p-5 transition ${selectedId === ngo.id ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border hover:border-primary/50"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <IconBuildingCommunity size={21} />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-foreground">{ngo.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <IconMapPin size={13} />
                      {ngo.address || "Location not provided"}
                    </p>
                  </div>
                </div>
                {selectedId === ngo.id ? (
                  <IconCircleCheck className="text-primary" size={21} />
                ) : null}
              </div>
              <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {ngo.description || "Mission details not provided yet."}
              </p>
              <div className="mt-5 grid gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <IconShieldCheck size={15} className="shrink-0 text-emerald-600" />
                  <span className="font-semibold text-emerald-700">
                    Verified organization
                  </span>
                </div>
                {ngo.email ? (
                  <div className="flex items-center gap-2">
                    <IconMail size={15} className="shrink-0" />
                    <span className="truncate">{ngo.email}</span>
                  </div>
                ) : null}
                {ngo.phone ? (
                  <div className="flex items-center gap-2">
                    <IconPhone size={15} className="shrink-0" />
                    <span>{ngo.phone}</span>
                  </div>
                ) : null}
                {ngo.latitude !== null && ngo.longitude !== null ? (
                  <div className="flex items-center gap-2">
                    <IconMapPin size={15} className="shrink-0" />
                    <span>Mapped location available</span>
                  </div>
                ) : null}
              </div>
              <div className="mt-5 flex justify-end border-t border-border pt-4">
                {ngo.applicationStatus ? (
                  <span
                    className={`inline-flex h-9 items-center rounded-md px-3 text-xs font-semibold ${ngo.applicationStatus === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
                  >
                    {ngo.applicationStatus === "ACTIVE"
                      ? "Already connected"
                      : "Application pending"}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(ngo)}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                  >
                    {selectedId === ngo.id ? <IconCheck size={15} /> : null}
                    {selectedId === ngo.id ? "Selected" : "Apply Now"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function PersonalStep({
  draft,
  update,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <SectionTitle
        title="Tell us about yourself"
        detail="These details help the NGO contact and understand you."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Full Name"
          value={draft.fullName}
          onChange={(value) => update("fullName", value)}
          required
        />
        <Field
          label="Email"
          value={draft.email}
          onChange={(value) => update("email", value)}
          type="email"
          required
        />
        <Field
          label="Phone Number"
          value={draft.phone}
          onChange={(value) => update("phone", value)}
          required
        />
        <Field
          label="City"
          value={draft.city}
          onChange={(value) => update("city", value)}
          required
        />
        <Field
          label="State / Region"
          value={draft.stateRegion}
          onChange={(value) => update("stateRegion", value)}
          required
        />
        <Field
          label="Country"
          value={draft.country}
          onChange={(value) => update("country", value)}
          required
        />
        <Field
          label="Date of Birth"
          value={draft.dateOfBirth}
          onChange={(value) => update("dateOfBirth", value)}
          type="date"
        />
        <Field
          label="Gender"
          value={draft.gender}
          onChange={(value) => update("gender", value)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Profile photo upload will be connected when the secure volunteer media bucket is
        added.
      </p>
    </div>
  );
}

function BackgroundStep({
  draft,
  update,
  toggle,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  toggle: (key: "languages", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <SectionTitle
        title="Tell us about your background"
        detail="Share the experience and context you would bring to this NGO."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">
          <span>Highest Education Level *</span>
          <Select
            value={draft.educationLevel}
            onChange={(val) =>
              update("educationLevel", val as SoloApplicationDraft["educationLevel"])
            }
            options={[
              { value: "School", label: "School" },
              { value: "Diploma", label: "Diploma" },
              { value: "Undergraduate", label: "Undergraduate" },
              { value: "Postgraduate", label: "Postgraduate" },
              { value: "Other", label: "Other" },
            ]}
          />
        </label>
        <Field
          label="Field of Study / Specialization"
          value={draft.fieldOfStudy}
          onChange={(value) => update("fieldOfStudy", value)}
        />
        <Field
          label="Institution Name"
          value={draft.institutionName}
          onChange={(value) => update("institutionName", value)}
        />
        <Field
          label="Current Course / Program"
          value={draft.currentCourse}
          onChange={(value) => update("currentCourse", value)}
        />
        <Field
          label="Current Occupation"
          value={draft.occupation}
          onChange={(value) => update("occupation", value)}
          required
        />
        <Field
          label="Organization / Company"
          value={draft.organizationName}
          onChange={(value) => update("organizationName", value)}
        />
        <Field
          label="Years of Experience"
          value={draft.yearsOfExperience}
          onChange={(value) => update("yearsOfExperience", value)}
          type="number"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.currentlyStudying}
          onChange={(event) => update("currentlyStudying", event.target.checked)}
        />
        Currently studying
      </label>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Languages *</h3>
        <ChoiceChips
          items={LANGUAGES}
          selected={draft.languages}
          onToggle={(item) => toggle("languages", item)}
        />
      </div>
      <div className="rounded-lg border border-border bg-background p-4">
        <h3 className="text-sm font-semibold">Previous volunteering</h3>
        <div className="mt-3 flex gap-4 text-sm">
          <label>
            <input
              type="radio"
              checked={draft.previousVolunteering}
              onChange={() => update("previousVolunteering", true)}
            />{" "}
            Yes
          </label>
          <label>
            <input
              type="radio"
              checked={!draft.previousVolunteering}
              onChange={() => update("previousVolunteering", false)}
            />{" "}
            No
          </label>
        </div>
        {draft.previousVolunteering ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Organization Name"
              value={draft.previousOrganizationName}
              onChange={(value) => update("previousOrganizationName", value)}
            />
            <Field
              label="Role"
              value={draft.previousRole}
              onChange={(value) => update("previousRole", value)}
            />
            <Field
              label="Duration"
              value={draft.previousDuration}
              onChange={(value) => update("previousDuration", value)}
            />
            <Field
              label="Main Responsibilities"
              value={draft.previousResponsibilities}
              onChange={(value) => update("previousResponsibilities", value)}
            />
          </div>
        ) : null}
      </div>
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Certifications / training</h3>
          <button
            type="button"
            onClick={() =>
              update("certifications", [
                ...draft.certifications,
                { name: "", issuingOrganization: "", year: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
          >
            <IconPlus size={15} /> Add Certification
          </button>
        </div>
        {draft.certifications.map((cert, index) => (
          <div key={index} className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field
              label="Certification Name"
              value={cert.name}
              onChange={(value) =>
                update(
                  "certifications",
                  draft.certifications.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, name: value } : item,
                  ),
                )
              }
            />
            <Field
              label="Issuing Organization"
              value={cert.issuingOrganization}
              onChange={(value) =>
                update(
                  "certifications",
                  draft.certifications.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, issuingOrganization: value } : item,
                  ),
                )
              }
            />
            <Field
              label="Year"
              value={cert.year}
              onChange={(value) =>
                update(
                  "certifications",
                  draft.certifications.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, year: value } : item,
                  ),
                )
              }
              type="number"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsStep({
  draft,
  update,
  toggle,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  toggle: (key: "skills" | "interests", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <SectionTitle
        title="How would you like to contribute?"
        detail="Choose the skills and causes that best match your interests."
      />
      <div>
        <h3 className="mb-3 text-sm font-semibold">
          Skills *{" "}
          <span className="font-normal text-muted-foreground">(choose up to 10)</span>
        </h3>
        <ChoiceChips
          items={SKILLS}
          selected={draft.skills}
          onToggle={(item) => toggle("skills", item)}
          limit={10}
        />
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">
          Areas of Interest *{" "}
          <span className="font-normal text-muted-foreground">(choose up to 5)</span>
        </h3>
        <ChoiceChips
          items={INTERESTS}
          selected={draft.interests}
          onToggle={(item) => toggle("interests", item)}
          limit={5}
        />
      </div>
      <label className="block space-y-1.5 text-sm font-medium">
        <span>Why do you want to volunteer with this NGO? *</span>
        <textarea
          value={draft.motivation}
          onChange={(event) => update("motivation", event.target.value)}
          maxLength={500}
          rows={5}
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
        <span className="text-xs font-normal text-muted-foreground">
          {draft.motivation.length}/500 characters, minimum 20
        </span>
      </label>
    </div>
  );
}

function AvailabilityStep({
  draft,
  update,
  toggle,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  toggle: (key: "preferredDays" | "preferredTimes", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <SectionTitle
        title="When and how can you volunteer?"
        detail="Set expectations so the NGO can match you with suitable opportunities."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">
          <span>Frequency</span>
          <Select
            value={draft.frequency}
            onChange={(val) =>
              update("frequency", val as SoloApplicationDraft["frequency"])
            }
            options={[
              { value: "Occasionally", label: "Occasionally" },
              { value: "Once a week", label: "Once a week" },
              { value: "2–3 days a week", label: "2–3 days a week" },
              { value: "4–5 days a week", label: "4–5 days a week" },
              { value: "Flexible", label: "Flexible" },
            ]}
          />
        </label>
        <label className="space-y-1.5 text-sm font-medium">
          <span>Volunteering Mode</span>
          <Select
            value={draft.volunteeringMode}
            onChange={(val) =>
              update("volunteeringMode", val as SoloApplicationDraft["volunteeringMode"])
            }
            options={[
              { value: "On-site", label: "On-site" },
              { value: "Remote", label: "Remote" },
              { value: "Hybrid", label: "Hybrid" },
            ]}
          />
        </label>
        <label className="space-y-1.5 text-sm font-medium">
          <span>Commitment</span>
          <Select
            value={draft.commitment}
            onChange={(val) =>
              update("commitment", val as SoloApplicationDraft["commitment"])
            }
            options={[
              { value: "One-time", label: "One-time" },
              { value: "Short-term", label: "Short-term" },
              { value: "Long-term", label: "Long-term" },
              { value: "Ongoing", label: "Ongoing" },
            ]}
          />
        </label>
        <Field
          label="Volunteer duration"
          value={draft.durationValue}
          onChange={(value) => update("durationValue", value)}
          type="number"
          required
        />
        <label className="space-y-1.5 text-sm font-medium">
          <span>Duration unit</span>
          <Select
            value={draft.durationUnit}
            onChange={(val) =>
              update("durationUnit", val as SoloApplicationDraft["durationUnit"])
            }
            options={[
              { value: "MONTHS", label: "Months" },
              { value: "YEARS", label: "Years" },
            ]}
          />
        </label>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Preferred Days *</h3>
        <ChoiceChips
          items={DAYS}
          selected={draft.preferredDays}
          onToggle={(item) => toggle("preferredDays", item)}
        />
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Preferred Time *</h3>
        <ChoiceChips
          items={TIMES}
          selected={draft.preferredTimes}
          onToggle={(item) => toggle("preferredTimes", item)}
        />
      </div>
    </div>
  );
}

function ReviewStep({
  draft,
  ngo,
  update,
  onEdit,
  onSubmit,
  submitting,
}: {
  draft: SoloApplicationDraft;
  ngo: PublicNgoItem | undefined;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  onEdit: (step: number) => void;
  onSubmit: () => Promise<void>;
  submitting: boolean;
}): React.JSX.Element {
  const summary = [
    [
      "Personal Information",
      `${draft.fullName || "Not provided"} · ${draft.email || "Not provided"} · ${draft.phone || "Not provided"}`,
    ],
    [
      "Background",
      `${draft.educationLevel}, ${draft.occupation || "occupation not provided"} · ${draft.languages.join(", ") || "languages not provided"}`,
    ],
    [
      "Skills & Interests",
      `${draft.skills.join(", ") || "No skills selected"} · ${draft.interests.join(", ") || "No interests selected"}`,
    ],
    [
      "Availability",
      `${draft.frequency} · ${draft.volunteeringMode} · ${draft.commitment} · ${draft.preferredDays.join(", ") || "No days selected"}`,
    ],
  ];
  return (
    <div className="space-y-6">
      <SectionTitle
        title="Review & submit"
        detail="Check your information before sending this application to the NGO."
      />
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Selected NGO
        </p>
        <p className="mt-1 font-heading text-lg font-bold text-foreground">
          {ngo?.name || "No NGO selected"}
        </p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <IconMapPin size={15} />
          {ngo?.address || "Location not provided"}
        </p>
      </div>
      <div className="divide-y divide-border rounded-lg border border-border">
        {summary.map(([title, value], index) => (
          <div key={title} className="flex items-start justify-between gap-4 p-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{value}</p>
            </div>
            <button
              type="button"
              onClick={() => onEdit(index + 1)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Edit
            </button>
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-lg border border-border bg-background p-4">
        <p className="text-sm font-semibold text-foreground">Consent *</p>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.confirmsAccuracy}
            onChange={(event) => update("confirmsAccuracy", event.target.checked)}
          />
          I confirm that the information provided is accurate.
        </label>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.agreesToGuidelines}
            onChange={(event) => update("agreesToGuidelines", event.target.checked)}
          />
          I agree to follow the selected NGO&apos;s volunteer guidelines.
        </label>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.understandsReview}
            onChange={(event) => update("understandsReview", event.target.checked)}
          />
          I understand that my application will be reviewed by the NGO.
        </label>
      </div>
      <button
        type="button"
        disabled={submitting}
        onClick={() => void onSubmit()}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <IconShieldCheck size={18} />
        {submitting ? "Submitting application..." : "Submit Application"}
      </button>
    </div>
  );
}
