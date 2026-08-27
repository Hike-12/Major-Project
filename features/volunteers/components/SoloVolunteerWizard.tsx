"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCircleCheck,
  IconHeartHandshake,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useVerifiedNgos } from "@/features/ngo/hooks/useVerifiedNgos";
import { useSubmitSoloApplication } from "@/features/volunteers/hooks/useSubmitSoloApplication";
import { SoloVolunteerApplicationSchema } from "@/features/volunteers/schemas/solo-application.schema";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";
import { StepNgoSelect } from "./solo/StepNgoSelect";
import { StepPersonal } from "./solo/StepPersonal";
import { StepBackground } from "./solo/StepBackground";
import { StepSkills } from "./solo/StepSkills";
import { StepAvailability } from "./solo/StepAvailability";
import { StepReview } from "./solo/StepReview";

const STEPS = [
  "NGO",
  "Personal Details",
  "Background",
  "Skills & Interests",
  "Availability",
  "Review & Submit",
];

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
          <div className="flex-1">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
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
              className={`flex items-center gap-2 text-xs font-semibold ${
                index === step
                  ? "text-primary"
                  : index < step
                    ? "text-emerald-700"
                    : "text-muted-foreground"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                  index < step
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : index === step
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border"
                }`}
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
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        {step === 0 ? (
          <StepNgoSelect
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
        {step === 1 ? <StepPersonal draft={draft} update={update} /> : null}
        {step === 2 ? (
          <StepBackground draft={draft} update={update} toggle={toggle} />
        ) : null}
        {step === 3 ? <StepSkills draft={draft} update={update} toggle={toggle} /> : null}
        {step === 4 ? (
          <StepAvailability draft={draft} update={update} toggle={toggle} />
        ) : null}
        {step === 5 ? (
          <StepReview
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
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted transition-colors"
          >
            <IconArrowLeft size={17} /> Back
          </button>
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            Continue <IconArrowRight size={17} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
