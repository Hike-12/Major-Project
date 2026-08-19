import {
  IconBuildingCommunity,
  IconUsersGroup,
  IconHeartHandshake,
  IconPackageExport,
  IconArrowsSplit,
  IconReportSearch,
  IconBrain,
  IconMapPin,
} from "@tabler/icons-react";

interface Capability {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const coordinationCapabilities: Capability[] = [
  {
    icon: IconBuildingCommunity,
    title: "NGO coordination",
    description:
      "A shared platform where approved NGOs operate side by side — each managing its own beneficiaries, resources, and activities while gaining visibility into what others have available.",
  },
  {
    icon: IconUsersGroup,
    title: "Volunteer management",
    description:
      "Volunteers discover and join NGO activities. NGOs choose between auto-accept and manual approval, keeping control over who participates while volunteers find meaningful work.",
  },
  {
    icon: IconHeartHandshake,
    title: "Beneficiary management",
    description:
      "NGO users register beneficiaries as global platform entities. Each beneficiary can receive assistance from multiple NGOs, with privacy controls that protect sensitive information.",
  },
];

const resourceCapabilities: Capability[] = [
  {
    icon: IconPackageExport,
    title: "Donation & resource tracking",
    description:
      "Every donation is logged with pickup details. Once collected, it becomes a managed resource inside the NGO's inventory — traceable from donor to delivery.",
  },
  {
    icon: IconArrowsSplit,
    title: "Allocation & distribution",
    description:
      "The platform recommends eligible beneficiaries ranked by urgency and proximity. The NGO makes the final decision — the system supports, humans decide.",
  },
  {
    icon: IconReportSearch,
    title: "Auditability",
    description:
      "Meaningful domain events — claims, allocations, status changes — are logged automatically. Donors, NGOs, and beneficiaries all see where resources went.",
  },
];

const advancedCapabilities: Capability[] = [
  {
    icon: IconBrain,
    title: "AI-assisted prioritization",
    description:
      "Machine recommendations surface the beneficiaries who need help most urgently, factoring in location, recent assistance history, and resource availability.",
  },
  {
    icon: IconMapPin,
    title: "Location-aware coordination",
    description:
      "Geospatial awareness connects resources to needs by proximity. Donation centres, beneficiary concentrations, and volunteer activity all benefit from location context.",
  },
];

export function PlatformCapabilities(): React.JSX.Element {
  return (
    <section
      id="platform"
      aria-label="Platform capabilities"
      className="w-full bg-background"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        {/* Section header */}
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Built for the work that matters
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Every capability is designed around the real workflow of NGOs,
            volunteers, and the people they serve.
          </p>
        </div>

        {/* ================================================================ */}
        {/* Block 1 — Split layout: editorial left, icon cluster right       */}
        {/* ================================================================ */}
        <div className="mt-16 grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: editorial copy */}
          <div className="flex flex-col gap-5">
            <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              One platform, every stakeholder
            </h3>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              NGOs, volunteers, and beneficiaries operate in the same system
              with role-appropriate views. No more siloed spreadsheets or
              phone-tree coordination — everyone sees what they need to see,
              and nothing they should not.
            </p>

            {/* Icon cluster — three icons in a tight row */}
            <div className="mt-3 flex flex-wrap gap-6">
              {coordinationCapabilities.map((cap) => (
                <div
                  key={cap.title}
                  className="flex items-start gap-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <cap.icon size={20} aria-hidden />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-heading text-sm font-semibold leading-tight text-foreground">
                      {cap.title}
                    </span>
                    <p className="max-w-[260px] text-xs leading-relaxed text-muted-foreground">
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
        <div className="mt-24 border-t border-border pt-20 lg:pt-28">
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Resources that stay accountable
            </h3>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              From the moment a donation is submitted to the moment it reaches
              a beneficiary, every step is visible and every decision is
              recorded.
            </p>
          </div>

          {/* Three restrained cards in a row */}
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resourceCapabilities.map((cap) => (
              <div
                key={cap.title}
                className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6"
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
        <div className="mt-24 border-t border-border pt-20 lg:pt-28">
          <div className="flex flex-col gap-4">
            <h3 className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              Smarter decisions, grounded in data
            </h3>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              AI and location awareness work together to surface what matters —
              without ever taking control away from the people on the ground.
            </p>
          </div>

          {/* Icon-led list: two items side by side on desktop */}
          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {advancedCapabilities.map((cap) => (
              <div
                key={cap.title}
                className="flex gap-5 rounded-lg bg-muted/60 p-6"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <cap.icon size={24} aria-hidden />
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
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 280"
      width="400"
      height="280"
      className="h-auto w-full max-w-[400px]"
      fill="none"
      role="img"
      aria-label="Three interconnected stakeholder nodes representing NGOs, volunteers, and beneficiaries"
    >
      {/* Connecting lines */}
      <g stroke="var(--color-border)" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.6">
        <line x1="200" y1="60" x2="80" y2="200" />
        <line x1="200" y1="60" x2="320" y2="200" />
        <line x1="80" y1="220" x2="320" y2="220" />
      </g>

      {/* NGO node (top center) */}
      <g>
        <circle cx="200" cy="40" r="28" fill="var(--color-primary)" opacity="0.12" stroke="var(--color-primary)" strokeWidth="2" />
        <rect x="186" y="30" width="28" height="20" rx="2" fill="var(--color-primary)" opacity="0.8" />
        <rect x="191" y="35" width="7" height="7" rx="1" fill="var(--color-primary-foreground)" opacity="0.5" />
        <rect x="202" y="35" width="7" height="7" rx="1" fill="var(--color-primary-foreground)" opacity="0.5" />
        <text x="200" y="86" textAnchor="middle" fill="var(--color-primary)" fontFamily="var(--font-sans)" fontSize="12" fontWeight="600">
          NGO
        </text>
      </g>

      {/* Volunteer node (bottom left) */}
      <g>
        <circle cx="60" cy="210" r="28" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        <circle cx="60" cy="202" r="7" fill="var(--color-foreground)" opacity="0.6" />
        <path d="M46 220 Q46 212 60 212 Q74 212 74 220" fill="var(--color-foreground)" opacity="0.6" />
        <text x="60" y="256" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="12">
          Volunteer
        </text>
      </g>

      {/* Beneficiary node (bottom right) */}
      <g>
        <circle cx="340" cy="210" r="28" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        <circle cx="340" cy="202" r="7" fill="var(--color-foreground)" opacity="0.6" />
        <path d="M326 220 Q326 212 340 212 Q354 212 354 220" fill="var(--color-foreground)" opacity="0.6" />
        <text x="340" y="256" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="12">
          Beneficiary
        </text>
      </g>

      {/* Animated pulse dots */}
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .pc-pulse-1 { animation: pc-pulse 3s ease-in-out infinite; }
          .pc-pulse-2 { animation: pc-pulse 3s ease-in-out 0.5s infinite; }
          .pc-pulse-3 { animation: pc-pulse 3s ease-in-out 1.0s infinite; }
        }
        @keyframes pc-pulse {
          0%, 100% { opacity: 0.2; r: 2.5; }
          50% { opacity: 0.8; r: 4; }
        }
      `}</style>
      <circle className="pc-pulse-1" cx="200" cy="100" r="2.5" fill="var(--color-primary)" opacity="0.2" />
      <circle className="pc-pulse-2" cx="130" cy="170" r="2.5" fill="var(--color-primary)" opacity="0.2" />
      <circle className="pc-pulse-3" cx="270" cy="170" r="2.5" fill="var(--color-primary)" opacity="0.2" />
    </svg>
  );
}