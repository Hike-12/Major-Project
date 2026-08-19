import {
  IconUsersGroup,
  IconClipboardList,
  IconHeartHandshake,
  IconPackageExport,
  IconEye,
  IconReportSearch,
  IconArrowRight,
} from "@tabler/icons-react";

interface NgoFocus {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const focusAreas: NgoFocus[] = [
  {
    icon: IconClipboardList,
    title: "Coordinate resources",
    description:
      "Manage your inventory of donations, supplies, and funds in one place. See what is available, what is allocated, and what is running low — all updated in real time as your team works.",
  },
  {
    icon: IconUsersGroup,
    title: "Manage beneficiaries",
    description:
      "Register beneficiaries as global platform entities with privacy controls. Track assistance history across your NGO and others, so you never duplicate help someone already received.",
  },
  {
    icon: IconHeartHandshake,
    title: "Coordinate volunteers",
    description:
      "Post activities, set capacity, and choose between auto-accept or manual approval. Volunteers discover your work and sign up — you stay in control of who participates.",
  },
  {
    icon: IconPackageExport,
    title: "Track donations",
    description:
      "Every donation is logged from submission to delivery. Donors see where their contribution went. Your team sees what is incoming, what needs pickup, and what is already in hand.",
  },
  {
    icon: IconEye,
    title: "Improve visibility",
    description:
      "Share your NGO's capacity and needs with other approved organizations on the platform. SurplusConnect lets you offer excess resources to NGOs that can use them right now.",
  },
  {
    icon: IconReportSearch,
    title: "Traceability & informed allocation",
    description:
      "Every allocation is recorded with who received what, when, and why. The platform recommends beneficiaries by urgency and proximity — you make the final call with full context.",
  },
];

export function NgoSection(): React.JSX.Element {
  return (
    <section
      id="ngos"
      aria-label="For NGOs"
      className="w-full bg-muted"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        {/* ================================================================ */}
        {/* Split layout: editorial left, visual right                        */}
        {/* ================================================================ */}
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: editorial copy + focus list */}
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Built for how NGOs actually work
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                From intake to allocation, every tool is designed around the
                real workflow of organizations on the ground — not around a
                generic dashboard template.
              </p>
            </div>

            {/* Focus areas — icon-led list */}
            <div className="flex flex-col gap-5">
              {focusAreas.map((focus) => (
                <div key={focus.title} className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <focus.icon size={20} aria-hidden />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-heading text-sm font-semibold leading-tight text-foreground">
                      {focus.title}
                    </span>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {focus.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-2">
              <a
                href="/ngo-onboarding"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Register your NGO
                <IconArrowRight size={18} aria-hidden="true" />
              </a>
              <p className="mt-3 text-sm text-muted-foreground">
                Free to register. Your NGO is reviewed by a platform
                administrator before going live.
              </p>
            </div>
          </div>

          {/* Right: purposeful SVG — NGO operations visual */}
          <div
            className="flex items-center justify-center lg:justify-end"
            aria-hidden="true"
          >
            <NgoOperationsVisual />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * SVG composition representing NGO operations: a central hub (NGO)
 * connected to resources, volunteers, beneficiaries, and other NGOs,
 * with flow indicators showing coordination and traceability.
 * Respects prefers-reduced-motion.
 */
function NgoOperationsVisual() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 440"
      width="480"
      height="440"
      className="h-auto w-full max-w-[480px]"
      fill="none"
      role="img"
      aria-label="NGO operations hub connected to resources, volunteers, beneficiaries, and partner NGOs"
    >
      {/* ===== Connecting lines (neutral, dashed) ===== */}
      <g stroke="var(--color-border)" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.6">
        {/* Hub → Resources (top left) */}
        <line x1="240" y1="220" x2="100" y2="80" />
        {/* Hub → Volunteers (top right) */}
        <line x1="240" y1="220" x2="380" y2="80" />
        {/* Hub → Beneficiaries (bottom left) */}
        <line x1="240" y1="220" x2="100" y2="360" />
        {/* Hub → Partner NGOs (bottom right) */}
        <line x1="240" y1="220" x2="380" y2="360" />
      </g>

      {/* ===== Central NGO hub ===== */}
      <g>
        {/* Outer ring */}
        <circle cx="240" cy="220" r="52" fill="var(--color-primary)" opacity="0.08" stroke="var(--color-primary)" strokeWidth="2" />
        {/* Inner circle */}
        <circle cx="240" cy="220" r="36" fill="var(--color-primary)" opacity="0.15" />
        {/* Building icon */}
        <rect x="222" y="206" width="36" height="28" rx="3" fill="var(--color-primary)" opacity="0.85" />
        <rect x="228" y="212" width="8" height="8" rx="1" fill="var(--color-primary-foreground)" opacity="0.5" />
        <rect x="242" y="212" width="8" height="8" rx="1" fill="var(--color-primary-foreground)" opacity="0.5" />
        <rect x="236" y="212" width="8" height="8" rx="1" fill="var(--color-primary-foreground)" opacity="0.5" />
        {/* Label */}
        <text x="240" y="290" textAnchor="middle" fill="var(--color-primary)" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600">
          NGO Hub
        </text>
      </g>

      {/* ===== Resources node (top left) ===== */}
      <g>
        <circle cx="80" cy="60" r="30" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* Package / box icon */}
        <rect x="66" y="48" width="28" height="20" rx="2" fill="var(--color-foreground)" opacity="0.7" />
        <line x1="72" y1="48" x2="72" y2="68" stroke="var(--color-muted)" strokeWidth="1" />
        <line x1="88" y1="48" x2="88" y2="68" stroke="var(--color-muted)" strokeWidth="1" />
        {/* Label */}
        <text x="80" y="108" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="11">
          Resources
        </text>
      </g>

      {/* ===== Volunteers node (top right) ===== */}
      <g>
        <circle cx="400" cy="60" r="30" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* People icon — two simplified figures */}
        <circle cx="390" cy="50" r="5" fill="var(--color-foreground)" opacity="0.6" />
        <path d="M382 62 Q382 56 390 56 Q398 56 398 62" fill="var(--color-foreground)" opacity="0.6" />
        <circle cx="408" cy="50" r="5" fill="var(--color-foreground)" opacity="0.6" />
        <path d="M400 62 Q400 56 408 56 Q416 56 416 62" fill="var(--color-foreground)" opacity="0.6" />
        {/* Label */}
        <text x="400" y="108" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="11">
          Volunteers
        </text>
      </g>

      {/* ===== Beneficiaries node (bottom left) ===== */}
      <g>
        <circle cx="80" cy="380" r="30" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* Person + heart icon */}
        <circle cx="80" cy="370" r="6" fill="var(--color-foreground)" opacity="0.6" />
        <path d="M66 386 Q66 378 80 378 Q94 378 94 386" fill="var(--color-foreground)" opacity="0.6" />
        <path
          d="M72 364 C72 361 75 359 77 361 L79 363 L81 361 C83 359 86 361 86 364 C86 367 79 370 79 370 C79 370 72 367 72 364Z"
          fill="var(--color-primary)"
          opacity="0.7"
          transform="translate(0 -2) scale(0.8)"
        />
        {/* Label */}
        <text x="80" y="428" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="11">
          Beneficiaries
        </text>
      </g>

      {/* ===== Partner NGOs node (bottom right) ===== */}
      <g>
        <circle cx="400" cy="380" r="30" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* Two small buildings */}
        <rect x="386" y="368" width="14" height="16" rx="1.5" fill="var(--color-foreground)" opacity="0.6" />
        <rect x="390" y="372" width="6" height="6" rx="0.5" fill="var(--color-muted)" opacity="0.8" />
        <rect x="404" y="372" width="14" height="12" rx="1.5" fill="var(--color-foreground)" opacity="0.6" />
        <rect x="407" y="375" width="6" height="5" rx="0.5" fill="var(--color-muted)" opacity="0.8" />
        {/* Label */}
        <text x="400" y="428" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="11">
          Partner NGOs
        </text>
      </g>

      {/* ===== Flow arrows on connecting lines ===== */}
      <g fill="var(--color-primary)" opacity="0.5">
        {/* Hub → Resources */}
        <polygon points="155,135 148,143 162,143" />
        {/* Hub → Volunteers */}
        <polygon points="325,135 318,143 332,143" />
        {/* Hub → Beneficiaries */}
        <polygon points="155,305 148,297 162,297" />
        {/* Hub → Partner NGOs */}
        <polygon points="325,305 318,297 332,297" />
      </g>

      {/* ===== Animated pulse dots (respects prefers-reduced-motion) ===== */}
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .ngo-pulse-1 { animation: ngo-pulse 3s ease-in-out infinite; }
          .ngo-pulse-2 { animation: ngo-pulse 3s ease-in-out 0.4s infinite; }
          .ngo-pulse-3 { animation: ngo-pulse 3s ease-in-out 0.8s infinite; }
          .ngo-pulse-4 { animation: ngo-pulse 3s ease-in-out 1.2s infinite; }
        }
        @keyframes ngo-pulse {
          0%, 100% { opacity: 0.2; r: 2.5; }
          50% { opacity: 0.8; r: 4; }
        }
      `}</style>
      <circle className="ngo-pulse-1" cx="170" cy="150" r="2.5" fill="var(--color-primary)" opacity="0.2" />
      <circle className="ngo-pulse-2" cx="310" cy="150" r="2.5" fill="var(--color-primary)" opacity="0.2" />
      <circle className="ngo-pulse-3" cx="170" cy="290" r="2.5" fill="var(--color-primary)" opacity="0.2" />
      <circle className="ngo-pulse-4" cx="310" cy="290" r="2.5" fill="var(--color-primary)" opacity="0.2" />
    </svg>
  );
}