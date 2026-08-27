"use client";

import React, { useState } from "react";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBuildingCommunity,
  IconCheck,
  IconCircleCheck,
  IconHeartHandshake,
  IconMapPin,
  IconPlus,
  IconSearch,
  IconShieldCheck,
  IconTrash,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/Select";
import { useVerifiedNgos } from "@/features/ngo/hooks/useVerifiedNgos";
import { useSubmitGroupApplication } from "@/features/volunteers/hooks/useSubmitGroupApplication";
import { GroupVolunteerApplicationSchema } from "@/features/volunteers/schemas/group-application.schema";
import type { PublicNgoItem } from "@/features/ngo/services/public-ngo.service";
import type {
  GroupApplicationDraft,
  GroupMemberDraft,
} from "@/features/volunteers/types/group-application.types";

const STEPS = [
  "NGO",
  "Group Details",
  "Coordinator",
  "Group Background",
  "Members & Availability",
  "Review & Submit",
];
const TYPES = [
  "College / Student Group",
  "Corporate / Employee Group",
  "Community Group",
  "Friends / Family",
  "School Group",
  "Organization / Institution",
  "Other",
] as const;
const ROLES = [
  "Team Leader",
  "Teacher / Faculty",
  "HR / Corporate Coordinator",
  "Community Leader",
  "Other",
] as const;
const SKILLS = [
  "Teaching",
  "Event Management",
  "Fundraising",
  "Social Media",
  "Photography",
  "Graphic Design",
  "Technology / IT",
  "Healthcare",
  "Public Speaking",
  "Administration",
  "Field Work",
  "Community Work",
  "Research",
  "Other",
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
  "Other",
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
  groupType: TYPES[0],
  groupSize: "2",
  city: "",
  description: "",
  groupLogoPath: "",
  coordinatorFullName: "",
  coordinatorEmail: "",
  coordinatorPhone: "",
  coordinatorRole: ROLES[0],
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
function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}): React.JSX.Element {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-foreground">
      <span>{label} *</span>
      <Select
        value={value}
        onChange={onChange}
        options={options.map((option) => ({ value: option, label: option }))}
      />
    </label>
  );
}
function TextArea({
  label,
  value,
  onChange,
  maxLength = 500,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}): React.JSX.Element {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-foreground">
      <span>{label} *</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        rows={4}
        className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
      />
      <span className="text-xs font-normal text-muted-foreground">
        {value.length}/{maxLength}
      </span>
    </label>
  );
}
function Chips({
  items,
  selected,
  onToggle,
  max,
}: {
  items: string[];
  selected: string[];
  onToggle: (item: string) => void;
  max?: number;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          disabled={
            !selected.includes(item) && max !== undefined && selected.length >= max
          }
          onClick={() => onToggle(item)}
          className={`rounded-md border px-3 py-2 text-xs font-medium ${selected.includes(item) ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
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
function Heading({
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

export function GroupVolunteerWizard({
  initialNgoId,
}: {
  initialNgoId?: string;
}): React.JSX.Element {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const selectedNgoId = initialNgoId ?? searchParams.get("ngoId");
  const [step, setStep] = useState(selectedNgoId ? 1 : 0);
  const [draft, setDraft] = useState<GroupApplicationDraft>({
    ...initialDraft,
    ngoId: selectedNgoId ?? "",
    coordinatorEmail: user?.email ?? "",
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
  ): void =>
    setDraft((current) => {
      if (key !== "groupSize") return { ...current, [key]: value };
      const size = Math.min(Math.max(Number(value) || 2, 2), 100);
      const members = current.members.slice(0, size);
      while (members.length < size) members.push(initialMember());
      if (members.length > 0) members[0] = { ...members[0], role: "COORDINATOR" };
      return { ...current, groupSize: String(size), members };
    });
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
      return setErrorMessage("Please choose an NGO before continuing.");
    if (step === 2) {
      if (
        !draft.coordinatorFullName.trim() ||
        draft.coordinatorFullName.trim().length < 2
      )
        return setErrorMessage("Please enter coordinator full name.");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (
        !draft.coordinatorEmail.trim() ||
        !emailRegex.test(draft.coordinatorEmail.trim())
      )
        return setErrorMessage("Please enter a valid coordinator email address.");
      if (!draft.coordinatorPhone.trim() || draft.coordinatorPhone.trim().length < 7)
        return setErrorMessage("Please enter a valid coordinator phone number.");
    }
    if (
      step === 4 &&
      (draft.members.length !== Number(draft.groupSize) ||
        draft.members.filter((member) => member.role === "COORDINATOR").length !== 1)
    )
      return setErrorMessage(
        "Add exactly one coordinator and make the member count match the group size.",
      );
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };
  const submit = async (): Promise<void> => {
    setErrorMessage(null);
    const parsed = GroupVolunteerApplicationSchema.safeParse({
      ...draft,
      groupSize: Number(draft.groupSize),
      durationValue: Number(draft.durationValue),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path[0] ? String(issue.path[0]) : "";
      return setErrorMessage(
        validationMessages[field] ||
          issue?.message ||
          "Please complete the required group details.",
      );
    }
    try {
      await submitMutation.mutateAsync(parsed.data);
      setSubmitted(true);
    } catch (submitError) {
      setErrorMessage(
        submitError instanceof Error
          ? submitError.message
          : "Unable to submit group application.",
      );
    }
  };

  if (submitted)
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-emerald-200 bg-card p-8 text-center shadow-xs sm:p-12">
        <IconCircleCheck className="mx-auto text-emerald-600" size={56} />
        <h1 className="mt-5 font-heading text-2xl font-bold text-foreground">
          Group Application Submitted
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your application for{" "}
          <strong className="text-foreground">{draft.groupName}</strong> has been sent to{" "}
          {selectedNgo?.name}.
        </p>
        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
          <IconShieldCheck size={17} /> Status: Pending NGO Approval
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          The NGO will review the group details and contact the coordinator.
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
              GROUP VOLUNTEER APPLICATION
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
              Volunteer as a group
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Apply together without requiring every group member to complete a solo
              application.
            </p>
          </div>
        </div>
      </header>
      <nav
        aria-label="Group application progress"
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
        {step === 1 ? <GroupDetails draft={draft} update={update} /> : null}
        {step === 2 ? <Coordinator draft={draft} update={update} /> : null}
        {step === 3 ? <Background draft={draft} update={update} toggle={toggle} /> : null}
        {step === 4 ? <Members draft={draft} update={update} toggle={toggle} /> : null}
        {step === 5 ? (
          <Review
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
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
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
      <Heading
        title="Choose an NGO to volunteer with"
        detail="Select a verified organization for your group application."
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
          className="h-11 w-full rounded-lg border border-input bg-background pl-10 text-sm outline-none focus:border-ring"
        />
      </label>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="flex justify-between rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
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
              className={`rounded-xl border p-5 ${selectedId === ngo.id ? "border-primary bg-primary/5" : "border-border"}`}
            >
              <div className="flex items-start gap-3">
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
              <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">
                {ngo.description || "Mission details not provided yet."}
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs text-emerald-700">
                <IconShieldCheck size={15} /> Verified organization
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => onSelect(ngo)}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground"
                >
                  {selectedId === ngo.id ? <IconCheck size={15} /> : null}
                  {selectedId === ngo.id ? "Selected" : "Choose NGO"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function GroupDetails({
  draft,
  update,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <Heading
        title="Tell us about your group"
        detail="Give the NGO a clear introduction to your group."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Group Name"
          value={draft.groupName}
          onChange={(value) => update("groupName", value)}
          required
        />
        <SelectField
          label="Group Type"
          value={draft.groupType}
          options={TYPES}
          onChange={(value) =>
            update("groupType", value as GroupApplicationDraft["groupType"])
          }
        />
        <Field
          label="Group Size"
          value={draft.groupSize}
          onChange={(value) => update("groupSize", value)}
          type="number"
          required
        />
        <Field
          label="City"
          value={draft.city}
          onChange={(value) => update("city", value)}
          required
        />
      </div>
      <TextArea
        label="Group Description"
        value={draft.description}
        onChange={(value) => update("description", value)}
      />
      <p className="text-xs text-muted-foreground">
        Group logo upload will be connected when the secure group media bucket is added.
      </p>
    </div>
  );
}

function Coordinator({
  draft,
  update,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <Heading
        title="Who will coordinate the group?"
        detail="One coordinator will receive NGO communication and manage the application."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Coordinator Full Name"
          value={draft.coordinatorFullName}
          onChange={(value) => update("coordinatorFullName", value)}
          required
        />
        <Field
          label="Email"
          value={draft.coordinatorEmail}
          onChange={(value) => update("coordinatorEmail", value)}
          type="email"
          required
        />
        <Field
          label="Phone Number"
          value={draft.coordinatorPhone}
          onChange={(value) => update("coordinatorPhone", value)}
          required
        />
        <SelectField
          label="Role in Group"
          value={draft.coordinatorRole}
          options={ROLES}
          onChange={(value) =>
            update("coordinatorRole", value as GroupApplicationDraft["coordinatorRole"])
          }
        />
        <SelectField
          label="Communication Preference"
          value={draft.coordinatorCommunicationPreference}
          options={["Email", "Phone", "SMS / WhatsApp"]}
          onChange={(value) =>
            update(
              "coordinatorCommunicationPreference",
              value as GroupApplicationDraft["coordinatorCommunicationPreference"],
            )
          }
        />
      </div>
    </div>
  );
}

function Background({
  draft,
  update,
  toggle,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
  toggle: (key: "skills" | "interests", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <Heading
        title="Tell us about your group"
        detail="Help the NGO understand your group’s purpose and experience."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextArea
          label="Group's Purpose"
          value={draft.purpose}
          onChange={(value) => update("purpose", value)}
        />
        <TextArea
          label="Group's Main Activities"
          value={draft.mainActivities}
          onChange={(value) => update("mainActivities", value)}
        />
        <Field
          label="How long has the group existed?"
          value={draft.durationExisting}
          onChange={(value) => update("durationExisting", value)}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.previousVolunteering}
          onChange={(event) => update("previousVolunteering", event.target.checked)}
        />
        Previous volunteering experience
      </label>
      {draft.previousVolunteering ? (
        <div className="grid gap-4 rounded-lg border border-border bg-background p-4 sm:grid-cols-2">
          <Field
            label="Previous NGO / Organization"
            value={draft.previousOrganization}
            onChange={(value) => update("previousOrganization", value)}
          />
          <Field
            label="Type of Activity"
            value={draft.previousActivityType}
            onChange={(value) => update("previousActivityType", value)}
          />
          <Field
            label="Duration"
            value={draft.previousDuration}
            onChange={(value) => update("previousDuration", value)}
          />
          <TextArea
            label="Description of Work"
            value={draft.previousDescription}
            onChange={(value) => update("previousDescription", value)}
          />
        </div>
      ) : null}
      <div>
        <h3 className="mb-3 text-sm font-semibold">Group Skills *</h3>
        <Chips
          items={SKILLS}
          selected={draft.skills}
          onToggle={(item) => toggle("skills", item)}
          max={10}
        />
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Group Interests *</h3>
        <Chips
          items={INTERESTS}
          selected={draft.interests}
          onToggle={(item) => toggle("interests", item)}
          max={5}
        />
      </div>
      <TextArea
        label="Why does your group want to volunteer with this NGO?"
        value={draft.motivation}
        onChange={(value) => update("motivation", value)}
      />
    </div>
  );
}

function Members({
  draft,
  update,
  toggle,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
  toggle: (key: "preferredDays" | "preferredTimes", item: string) => void;
}): React.JSX.Element {
  const setMember = (index: number, key: keyof GroupMemberDraft, value: string): void =>
    update(
      "members",
      draft.members.map((member, memberIndex) =>
        memberIndex === index ? { ...member, [key]: value } : member,
      ),
    );
  return (
    <div className="space-y-7">
      <Heading
        title="Add group members and availability"
        detail="Only the minimum information needed for this application is required."
      />
      <div className="space-y-3">
        {draft.members.map((member, index) => (
          <div
            key={index}
            className="grid gap-3 rounded-lg border border-border bg-background p-4 sm:grid-cols-[1fr_1fr_0.7fr_auto]"
          >
            <Field
              label="Full Name"
              value={member.fullName}
              onChange={(value) => setMember(index, "fullName", value)}
              required
            />
            <Field
              label="Email or Phone"
              value={member.emailOrPhone}
              onChange={(value) => setMember(index, "emailOrPhone", value)}
              required
            />
            <Field
              label="Age Group"
              value={member.ageGroup}
              onChange={(value) => setMember(index, "ageGroup", value)}
              required
            />
            <div className="flex items-end">
              <button
                type="button"
                disabled={draft.members.length <= 2}
                onClick={() =>
                  update(
                    "members",
                    draft.members.filter((_, memberIndex) => memberIndex !== index),
                  )
                }
                className="rounded-md p-2 text-destructive disabled:opacity-30"
                aria-label="Remove member"
              >
                <IconTrash size={17} />
              </button>
            </div>
            <SelectField
              label="Role"
              value={member.role}
              options={["COORDINATOR", "MEMBER"]}
              onChange={(value) =>
                setMember(index, "role", value as GroupMemberDraft["role"])
              }
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={draft.members.length >= 100}
        onClick={() => update("members", [...draft.members, initialMember()])}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
      >
        <IconPlus size={16} /> Add member
      </button>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Preferred Days *</h3>
        <Chips
          items={DAYS}
          selected={draft.preferredDays}
          onToggle={(item) => toggle("preferredDays", item)}
        />
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Preferred Time *</h3>
        <Chips
          items={TIMES}
          selected={draft.preferredTimes}
          onToggle={(item) => toggle("preferredTimes", item)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <SelectField
          label="Volunteering Mode"
          value={draft.volunteeringMode}
          options={["On-site", "Remote", "Hybrid"]}
          onChange={(value) =>
            update("volunteeringMode", value as GroupApplicationDraft["volunteeringMode"])
          }
        />
        <SelectField
          label="Commitment"
          value={draft.commitment}
          options={[
            "One-time group activity",
            "Occasional",
            "Short-term",
            "Long-term",
            "Ongoing",
          ]}
          onChange={(value) =>
            update("commitment", value as GroupApplicationDraft["commitment"])
          }
        />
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
              update("durationUnit", val as GroupApplicationDraft["durationUnit"])
            }
            options={[
              { value: "MONTHS", label: "Months" },
              { value: "YEARS", label: "Years" },
            ]}
          />
        </label>
      </div>
    </div>
  );
}

function Review({
  draft,
  ngo,
  update,
  onEdit,
  onSubmit,
  submitting,
}: {
  draft: GroupApplicationDraft;
  ngo: PublicNgoItem | undefined;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
  onEdit: (step: number) => void;
  onSubmit: () => Promise<void>;
  submitting: boolean;
}): React.JSX.Element {
  const sections = [
    [
      "Group",
      `${draft.groupName || "Not provided"} · ${draft.groupType} · ${draft.groupSize} members`,
    ],
    [
      "Coordinator",
      `${draft.coordinatorFullName || "Not provided"} · ${draft.coordinatorEmail || "Not provided"} · ${draft.coordinatorPhone || "Not provided"}`,
    ],
    [
      "Background",
      `${draft.purpose || "Purpose not provided"} · ${draft.mainActivities || "Activities not provided"}`,
    ],
    [
      "Skills & Interests",
      `${draft.skills.join(", ") || "No skills selected"} · ${draft.interests.join(", ") || "No interests selected"}`,
    ],
    [
      "Members",
      draft.members
        .map((member) => `${member.fullName || "Unnamed"} (${member.role})`)
        .join(", "),
    ],
  ];
  return (
    <div className="space-y-6">
      <Heading
        title="Review & submit"
        detail="Confirm your group application before sending it to the NGO."
      />
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <p className="text-xs font-semibold uppercase text-primary">Selected NGO</p>
        <p className="mt-1 font-heading text-lg font-bold text-foreground">
          {ngo?.name || "No NGO selected"}
        </p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <IconMapPin size={15} />
          {ngo?.address || "Location not provided"}
        </p>
      </div>
      <div className="divide-y divide-border rounded-lg border border-border">
        {sections.map(([title, value], index) => (
          <div key={title} className="flex items-start justify-between gap-4 p-4">
            <div>
              <h3 className="text-sm font-semibold">{title}</h3>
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
        <p className="text-sm font-semibold">Consent *</p>
        {(
          [
            [
              "confirmsAuthority",
              "I confirm that I am authorized to submit this application on behalf of the group.",
            ],
            ["confirmsAccuracy", "I confirm that the information provided is accurate."],
            ["agreesToGuidelines", "I agree to follow the NGO's volunteer guidelines."],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-start gap-2 text-sm text-muted-foreground"
          >
            <input
              type="checkbox"
              checked={draft[key]}
              onChange={(event) => update(key, event.target.checked)}
            />
            {label}
          </label>
        ))}
      </div>
      <button
        type="button"
        disabled={submitting}
        onClick={() => void onSubmit()}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
      >
        <IconShieldCheck size={18} />
        {submitting ? "Submitting group application..." : "Submit Group Application"}
      </button>
    </div>
  );
}
