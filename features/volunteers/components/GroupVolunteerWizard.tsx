"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCircleCheck,
  IconHeartHandshake,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useVerifiedNgos } from "@/features/ngo/hooks/useVerifiedNgos";
import { useSubmitGroupApplication } from "@/features/volunteers/hooks/useSubmitGroupApplication";
import { GroupVolunteerApplicationSchema } from "@/features/volunteers/schemas/group-application.schema";
import type {
  GroupApplicationDraft,
  GroupMemberDraft,
} from "@/features/volunteers/types/group-application.types";
import { StepNgoSelect } from "./group/StepNgoSelect";
import { StepGroupDetails } from "./group/StepGroupDetails";
import { StepCoordinator } from "./group/StepCoordinator";
import { StepBackground } from "./group/StepBackground";
import { StepMembers } from "./group/StepMembers";
import { StepReview } from "./group/StepReview";

const STEPS = [
  "NGO",
  "Group Details",
  "Coordinator",
  "Group Background",
  "Members & Availability",
  "Review & Submit",
];

const validationMessages: Record<string, string> = {
  ngoId: "Please choose an NGO before continuing.",
  groupName: "Please enter a group name (2–120 characters).",
  groupSize: "Group size must be between 2 and 100 members.",
  city: "Please enter the group’s city.",
  description:
    "Group description must be at least 20 characters. Please tell the NGO more about your group.",
  coordinatorFullName: "Please enter the coordinator’s full name.",
  coordinatorEmail: "Please enter a valid coordinator email address.",
  coordinatorPhone:
    "Please enter a valid coordinator phone number with at least 7 characters.",
  purpose: "Please describe the group’s purpose.",
  mainActivities: "Please describe the group’s main activities.",
  durationExisting: "Please tell us how long the group has existed.",
  skills: "Please select at least one group skill.",
  interests: "Please select at least one group interest.",
  motivation:
    "Group motivation must be at least 20 characters. Please tell us a little more.",
  members:
    "Make sure the member count matches the group size and exactly one member is the coordinator.",
  preferredDays: "Please select at least one preferred day.",
  preferredTimes: "Please select at least one preferred time.",
  durationValue: "Please enter a volunteering duration greater than zero.",
  confirmsAuthority: "Please confirm that you are authorized to submit this application.",
  confirmsAccuracy: "Please confirm that the group information is accurate.",
  agreesToGuidelines: "Please agree to follow the NGO’s volunteer guidelines.",
};

const initialMember = (role: GroupMemberDraft["role"] = "MEMBER"): GroupMemberDraft => ({
  fullName: "",
  emailOrPhone: "",
  ageGroup: "",
  role,
});

const initialDraft: GroupApplicationDraft = {
  ngoId: "",
  groupName: "",
  groupType: "College / Student Group",
  groupSize: "2",
  city: "",
  description: "",
  groupLogoPath: "",
  coordinatorFullName: "",
  coordinatorEmail: "",
  coordinatorPhone: "",
  coordinatorRole: "Team Leader",
  coordinatorCommunicationPreference: "Email",
  purpose: "",
  mainActivities: "",
  durationExisting: "",
  previousVolunteering: false,
  previousOrganization: "",
  previousActivityType: "",
  previousDuration: "",
  previousDescription: "",
  skills: [],
  interests: [],
  motivation: "",
  members: [initialMember("COORDINATOR"), initialMember()],
  preferredDays: [],
  preferredTimes: [],
  volunteeringMode: "On-site",
  commitment: "Ongoing",
  durationValue: "1",
  durationUnit: "MONTHS",
  confirmsAuthority: false,
  confirmsAccuracy: false,
  agreesToGuidelines: false,
};

export function GroupVolunteerWizard({
  initialNgoId,
}: {
  initialNgoId?: string;
}): React.JSX.Element {
  const searchParams = useSearchParams();
  const preselectedNgoId = initialNgoId || searchParams.get("ngoId") || "";

  const [step, setStep] = useState(preselectedNgoId ? 1 : 0);
  const [draft, setDraft] = useState<GroupApplicationDraft>({
    ...initialDraft,
    ngoId: preselectedNgoId,
  });
  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const { data, isLoading, error, refetch } = useVerifiedNgos(search);
  const submitMutation = useSubmitGroupApplication();
  const selectedNgo = data?.ngos.find((ngo) => ngo.id === draft.ngoId);

  const update = <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ): void => setDraft((current) => ({ ...current, [key]: value }));

  const toggle = (
    key: "skills" | "interests" | "preferredDays" | "preferredTimes",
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
      if (!draft.groupName.trim() || draft.groupName.trim().length < 2)
        return setErrorMessage("Please enter a group name (at least 2 characters).");
      if (!draft.city.trim()) return setErrorMessage("Please enter the group's city.");
      if (!draft.description.trim() || draft.description.trim().length < 20)
        return setErrorMessage(
          "Please provide a group description (at least 20 characters).",
        );
    }
    if (step === 2) {
      if (!draft.coordinatorFullName.trim())
        return setErrorMessage("Please enter the coordinator's full name.");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (
        !draft.coordinatorEmail.trim() ||
        !emailRegex.test(draft.coordinatorEmail.trim())
      )
        return setErrorMessage("Please enter a valid coordinator email address.");
      if (!draft.coordinatorPhone.trim() || draft.coordinatorPhone.trim().length < 7)
        return setErrorMessage("Please enter a valid coordinator phone number.");
    }
    if (step === 3) {
      if (!draft.purpose.trim())
        return setErrorMessage("Please describe the group's purpose.");
      if (!draft.skills.length || !draft.interests.length)
        return setErrorMessage(
          "Select at least one skill and one interest for the group.",
        );
    }
    if (step === 4) {
      if (!draft.preferredDays.length || !draft.preferredTimes.length)
        return setErrorMessage("Select your group's preferred days and times.");
      const filledMembers = draft.members.filter(
        (m) => m.fullName.trim() && m.emailOrPhone.trim(),
      );
      if (filledMembers.length < 2)
        return setErrorMessage("Please add details for at least 2 members.");
    }
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const submit = async (): Promise<void> => {
    setErrorMessage(null);
    const payload = {
      ...draft,
      groupSize: Number(draft.groupSize),
      durationValue: draft.durationValue ? Number(draft.durationValue) : undefined,
    };
    const parsed = GroupVolunteerApplicationSchema.safeParse(payload);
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
          Group Application Submitted Successfully
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your group application for <strong>{draft.groupName}</strong> has been sent to:
        </p>
        <p className="mt-1 text-lg font-bold text-foreground">{selectedNgo?.name}</p>
        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
          <IconShieldCheck size={17} /> Status: Pending NGO Review
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          The NGO coordinator will review the application and contact your lead
          coordinator.
        </p>
      </div>
    );

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <IconHeartHandshake size={24} />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-primary uppercase tracking-wider">
              GROUP VOLUNTEER APPLICATION
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
              {step === 0 ? "Find an NGO for your group" : "Register a volunteer group"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === 0
                ? "Browse verified organizations and choose an NGO your group wants to collaborate with."
                : "Register your student, corporate, or community group to volunteer collectively on relief drives."}
            </p>
          </div>
          <Link
            href="/volunteer-onboarding"
            className="shrink-0 text-xs font-semibold text-primary hover:underline"
          >
            Apply as solo volunteer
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
        {step === 1 ? <StepGroupDetails draft={draft} update={update} /> : null}
        {step === 2 ? <StepCoordinator draft={draft} update={update} /> : null}
        {step === 3 ? (
          <StepBackground draft={draft} update={update} toggle={toggle} />
        ) : null}
        {step === 4 ? (
          <StepMembers draft={draft} update={update} toggle={toggle} />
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
