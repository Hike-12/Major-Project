import {
  IconBuildingCommunity,
  IconUsersGroup,
  IconHeartHandshake,
  IconPackageExport,
  IconArrowsExchange,
  IconReportSearch,
  IconBrain,
  IconMapPin,
} from "@tabler/icons-react";

interface Capability {
  icon: React.ComponentType<{
    size?: number;
    className?: string;
    "aria-hidden"?: boolean;
  }>;
  title: string;
  description: string;
}

const coordinationCapabilities: Capability[] = [
  {
    icon: IconBuildingCommunity,
    title: "NGO Coordination Hub",
    description:
      "Verified NGOs work within their own secure workspaces while seeing shared city-level needs and available food batches.",
  },
  {
    icon: IconUsersGroup,
    title: "Volunteer Rosters",
    description:
      "Post weekend food drives, set volunteer caps, and approve signups with one click. Volunteers get exact meetup coordinates.",
  },
  {
    icon: IconHeartHandshake,
    title: "Beneficiary Directory",
    description:
      "Register recipient families with privacy safeguards. Track assistance history so help is distributed fairly without duplicate handoffs.",
  },
];

const resourceCapabilities: Capability[] = [
  {
    icon: IconPackageExport,
    title: "Live Donation Tracking",
    description:
      "Track every food batch from initial donor submission, through NGO collection, to final packaging and delivery.",
  },
  {
    icon: IconArrowsExchange,
    title: "Internal Resource Sharing",
    description:
      "When an NGO receives more food than it can distribute before expiry, it can route the excess to partner NGOs nearby.",
  },
  {
    icon: IconReportSearch,
    title: "Full Audit History",
    description:
      "Every claim, allocation, and delivery is recorded permanently. Clear records for donors, administrators, and participating NGOs.",
  },
];

const smartCapabilities: Capability[] = [
  {
    icon: IconBrain,
    title: "Smart Priority Scoring",
    description:
      "Algorithmic scoring highlights families with higher urgency levels, larger households, and longer gaps since last aid.",
  },
  {
    icon: IconMapPin,
    title: "Proximity & Map Context",
    description:
      "OpenStreetMap integration matches donations, collection centres, and distribution drives to reduce unnecessary transport time.",
  },
];

export function PlatformCapabilities(): React.JSX.Element {
  return (
    <section
      id="platform"
      aria-label="Platform capabilities"
      className="w-full bg-card border-t border-border/40"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
        {/* Section header */}
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Built for what ground teams actually need
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Every feature is designed around real grassroots relief operations, not
            corporate theory.
          </p>
        </div>

        {/* ================================================================ */}
        {/* Block 1 — Asymmetric layout: vertical list + SVG visual         */}
        {/* ================================================================ */}
        <div className="mt-16 grid items-center gap-12 lg:mt-24 lg:grid-cols-2 lg:gap-16">
          {/* Left: list of capabilities */}
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-2">
              <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
                Unified Stakeholder Workspaces
              </h3>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                NGOs, volunteers, and beneficiaries get clear, role-specific views. No
                messy communication channels or conflicting spreadsheets.
              </p>
            </div>

            <div className="flex flex-col gap-6 pt-2">
              {coordinationCapabilities.map((cap) => (
                <div key={cap.title} className="flex items-start gap-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card shadow-sm text-primary">
                    <cap.icon size={22} aria-hidden />
                  </div>
                  <div className="flex flex-col gap-1.5 pt-0.5">
                    <span className="font-heading text-base font-semibold leading-tight text-foreground">
                      {cap.title}
                    </span>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {cap.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: restrained visual — interconnected nodes SVG */}
          <div
            className="flex items-center justify-center lg:justify-end"
            aria-hidden="true"
          >
            <StakeholderNodes />
          </div>
        </div>

        {/* ================================================================ */}
        {/* Block 2 — Restrained card row (3 cards, not a grid)              */}
        {/* ================================================================ */}
        <div className="mt-24 border-t border-border/40 pt-20 lg:pt-28">
          <div className="flex flex-col gap-3">
            <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Resource Logistics &amp; Inventory
            </h3>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              From single food parcels to bulk community donations, manage inventory
              transparently and share surplus with nearby partner groups.
            </p>
          </div>

          {/* Three restrained cards in a row */}
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resourceCapabilities.map((cap) => (
              <div
                key={cap.title}
                className="flex flex-col gap-4 rounded-md border border-border bg-card p-6 shadow-sm"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-md bg-muted text-foreground">
                  <cap.icon size={22} aria-hidden />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="font-heading text-base font-semibold leading-tight text-foreground">
                    {cap.title}
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {cap.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ================================================================ */}
        {/* Block 3 — Icon-led list with alternating background              */}
        {/* ================================================================ */}
        <div className="mt-24 border-t border-border/40 pt-20 lg:pt-28">
          <div className="flex flex-col gap-3">
            <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Decision Support &amp; Local Mapping
            </h3>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Smart suggestions calculate urgency and travel distance, while keeping
              coordinators firmly in the driver&apos;s seat.
            </p>
          </div>

          {/* Icon-led list: two items side by side on desktop */}
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {smartCapabilities.map((cap) => (
              <div key={cap.title} className="flex gap-5 rounded-md bg-muted/50 p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <cap.icon size={24} aria-hidden />
                </div>
                <div className="flex flex-col gap-2 pt-1">
                  <span className="font-heading text-base font-semibold leading-tight text-foreground">
                    {cap.title}
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {cap.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * SVG composition: three interconnected stakeholder nodes
 * (NGO, Volunteer, Beneficiary) with subtle connecting lines.
 * Respects prefers-reduced-motion.
 */
function StakeholderNodes() {
  return (
    <div className="relative flex h-[320px] w-full max-w-[400px] items-center justify-center">
      {/* Connecting lines */}
      <svg
        className="absolute inset-0 h-full w-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 400 320"
        fill="none"
        aria-hidden="true"
      >
        <g
          stroke="var(--color-border)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          className="opacity-60"
        >
          <line x1="200" y1="80" x2="80" y2="240" />
          <line x1="200" y1="80" x2="320" y2="240" />
          <line x1="80" y1="240" x2="320" y2="240" />
        </g>
      </svg>

      {/* NGO Node */}
      <div className="absolute top-[40px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border/60 bg-card shadow-sm text-primary transition-transform hover:scale-105">
          <IconBuildingCommunity size={28} />
        </div>
        <span className="font-heading text-sm font-bold text-foreground">NGO</span>
      </div>

      {/* Volunteer Node */}
      <div className="absolute bottom-[40px] left-[40px] flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border/60 bg-card shadow-sm text-muted-foreground transition-transform hover:scale-105">
          <IconUsersGroup size={28} />
        </div>
        <span className="font-heading text-sm font-bold text-muted-foreground">
          Volunteer
        </span>
      </div>

      {/* Beneficiary Node */}
      <div className="absolute bottom-[40px] right-[40px] flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border/60 bg-card shadow-sm text-muted-foreground transition-transform hover:scale-105">
          <IconHeartHandshake size={28} />
        </div>
        <span className="font-heading text-sm font-bold text-muted-foreground">
          Beneficiary
        </span>
      </div>
    </div>
  );
}
