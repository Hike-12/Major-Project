import {
  IconSearch,
  IconClipboardCheck,
  IconBuildingCommunity,
  IconMapPinHeart,
  IconArrowRight,
} from "@tabler/icons-react";

interface VolunteerTheme {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const themes: VolunteerTheme[] = [
  {
    icon: IconSearch,
    title: "Discover opportunities",
    description:
      "Browse activities posted by approved NGOs near you. Filter by location, cause, and time commitment — find work that fits your schedule and skills.",
  },
  {
    icon: IconClipboardCheck,
    title: "Register for activities",
    description:
      "Sign up for the activities that matter to you. NGOs can auto-accept or manually approve — either way, you know where to go and what to do when you arrive.",
  },
  {
    icon: IconBuildingCommunity,
    title: "Coordinate with NGOs",
    description:
      "Stay in sync with the organizations you support. See activity details, communicate needs, and build relationships with the teams doing the work on the ground.",
  },
  {
    icon: IconMapPinHeart,
    title: "Stay connected to distribution",
    description:
      "Follow the impact of your work. See where resources go after you help sort, pack, or deliver them — your contribution is part of a traceable chain from donor to beneficiary.",
  },
];

export function VolunteerSection(): React.JSX.Element {
  return (
    <section
      id="volunteers"
      aria-label="For volunteers"
      className="w-full bg-background"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        {/* ================================================================ */}
        {/* Split layout: visual left, editorial right (reversed from NGO)   */}
        {/* ================================================================ */}
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: purposeful SVG — volunteer coordination visual */}
          <div
            className="flex items-center justify-center lg:justify-start order-last lg:order-first"
            aria-hidden="true"
          >
            <VolunteerCoordinationVisual />
          </div>

          {/* Right: editorial copy + theme cards */}
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Your time, your impact
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                Volunteers are the backbone of every relief effort. The platform
                connects you directly to the NGOs and activities where your help
                makes the biggest difference — no guesswork, no wasted trips.
              </p>
            </div>

            {/* Theme cards — 2×2 grid of restrained cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {themes.map((theme) => (
                <div
                  key={theme.title}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <theme.icon size={18} aria-hidden />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="font-heading text-sm font-semibold leading-tight text-foreground">
                      {theme.title}
                    </span>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {theme.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-2">
              <a
                href="/volunteer-onboarding"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Join as a volunteer
                <IconArrowRight size={18} aria-hidden="true" />
              </a>
              <p className="mt-3 text-sm text-muted-foreground">
                Create a free account. Discover activities near you and start
                making a difference.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * SVG composition representing volunteer coordination: a central volunteer
 * figure connected to multiple NGO activity nodes, with flow indicators
 * showing discovery, registration, and participation.
 * Respects prefers-reduced-motion.
 */
function VolunteerCoordinationVisual() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 440"
      width="480"
      height="440"
      className="h-auto w-full max-w-[480px]"
      fill="none"
      role="img"
      aria-label="Volunteer connected to multiple NGO activities through discovery, registration, and participation"
    >
      {/* ===== Connecting lines (neutral, dashed) ===== */}
      <g
        stroke="var(--color-border)"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        opacity="0.6"
      >
        {/* Volunteer → Activity 1 (top left) */}
        <line x1="240" y1="220" x2="100" y2="80" />
        {/* Volunteer → Activity 2 (top right) */}
        <line x1="240" y1="220" x2="380" y2="80" />
        {/* Volunteer → Activity 3 (bottom left) */}
        <line x1="240" y1="220" x2="100" y2="360" />
        {/* Volunteer → Activity 4 (bottom right) */}
        <line x1="240" y1="220" x2="380" y2="360" />
      </g>

      {/* ===== Central volunteer figure ===== */}
      <g>
        {/* Outer ring */}
        <circle
          cx="240"
          cy="220"
          r="52"
          fill="var(--color-primary)"
          opacity="0.08"
          stroke="var(--color-primary)"
          strokeWidth="2"
        />
        {/* Inner circle */}
        <circle
          cx="240"
          cy="220"
          r="36"
          fill="var(--color-primary)"
          opacity="0.15"
        />
        {/* Person icon */}
        <circle cx="240" cy="210" r="9" fill="var(--color-primary)" opacity="0.85" />
        <path
          d="M222 234 Q222 222 240 222 Q258 222 258 234"
          fill="var(--color-primary)"
          opacity="0.85"
        />
        {/* Helping hands — two small arcs beside the figure */}
        <path
          d="M212 218 C208 214 206 210 208 206"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.6"
        />
        <path
          d="M268 218 C272 214 274 210 272 206"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.6"
        />
        {/* Label */}
        <text
          x="240"
          y="290"
          textAnchor="middle"
          fill="var(--color-primary)"
          fontFamily="var(--font-sans)"
          fontSize="13"
          fontWeight="600"
        >
          Volunteer
        </text>
      </g>

      {/* ===== Activity node 1 — Food distribution (top left) ===== */}
      <g>
        <circle
          cx="80"
          cy="60"
          r="30"
          fill="var(--color-muted)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        {/* Plate / bowl icon */}
        <ellipse cx="80" cy="52" rx="12" ry="4" fill="var(--color-foreground)" opacity="0.6" />
        <ellipse cx="80" cy="50" rx="8" ry="3" fill="var(--color-foreground)" opacity="0.8" />
        <rect x="74" y="58" width="12" height="3" rx="1" fill="var(--color-foreground)" opacity="0.4" />
        {/* Label */}
        <text
          x="80"
          y="108"
          textAnchor="middle"
          fill="var(--color-muted-foreground)"
          fontFamily="var(--font-sans)"
          fontSize="11"
        >
          Food distribution
        </text>
      </g>

      {/* ===== Activity node 2 — Sorting centre (top right) ===== */}
      <g>
        <circle
          cx="400"
          cy="60"
          r="30"
          fill="var(--color-muted)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        {/* Package / sorting icon */}
        <rect x="386" y="48" width="28" height="20" rx="2" fill="var(--color-foreground)" opacity="0.7" />
        <line x1="392" y1="48" x2="392" y2="68" stroke="var(--color-muted)" strokeWidth="1" />
        <line x1="400" y1="48" x2="400" y2="68" stroke="var(--color-muted)" strokeWidth="1" />
        <line x1="408" y1="48" x2="408" y2="68" stroke="var(--color-muted)" strokeWidth="1" />
        {/* Label */}
        <text
          x="400"
          y="108"
          textAnchor="middle"
          fill="var(--color-muted-foreground)"
          fontFamily="var(--font-sans)"
          fontSize="11"
        >
          Sorting centre
        </text>
      </g>

      {/* ===== Activity node 3 — Community kitchen (bottom left) ===== */}
      <g>
        <circle
          cx="80"
          cy="380"
          r="30"
          fill="var(--color-muted)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        {/* Building with heart */}
        <rect x="66" y="368" width="28" height="20" rx="2" fill="var(--color-foreground)" opacity="0.7" />
        <rect x="72" y="374" width="7" height="7" rx="1" fill="var(--color-muted)" opacity="0.8" />
        <rect x="83" y="374" width="7" height="7" rx="1" fill="var(--color-muted)" opacity="0.8" />
        <path
          d="M72 362 C72 359 75 357 77 359 L79 361 L81 359 C83 357 86 359 86 362 C86 365 79 368 79 368 C79 368 72 365 72 362Z"
          fill="var(--color-primary)"
          opacity="0.7"
          transform="translate(0 -2) scale(0.7)"
        />
        {/* Label */}
        <text
          x="80"
          y="428"
          textAnchor="middle"
          fill="var(--color-muted-foreground)"
          fontFamily="var(--font-sans)"
          fontSize="11"
        >
          Community kitchen
        </text>
      </g>

      {/* ===== Activity node 4 — Delivery & logistics (bottom right) ===== */}
      <g>
        <circle
          cx="400"
          cy="380"
          r="30"
          fill="var(--color-muted)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        {/* Arrow / delivery icon */}
        <path
          d="M386 374 L406 374 L406 368 L416 378 L406 388 L406 382 L386 382 Z"
          fill="var(--color-foreground)"
          opacity="0.7"
        />
        {/* Label */}
        <text
          x="400"
          y="428"
          textAnchor="middle"
          fill="var(--color-muted-foreground)"
          fontFamily="var(--font-sans)"
          fontSize="11"
        >
          Delivery &amp; logistics
        </text>
      </g>

      {/* ===== Flow arrows on connecting lines ===== */}
      <g fill="var(--color-primary)" opacity="0.5">
        {/* Volunteer → Food distribution */}
        <polygon points="155,135 148,143 162,143" />
        {/* Volunteer → Sorting centre */}
        <polygon points="325,135 318,143 332,143" />
        {/* Volunteer → Community kitchen */}
        <polygon points="155,305 148,297 162,297" />
        {/* Volunteer → Delivery */}
        <polygon points="325,305 318,297 332,297" />
      </g>

      {/* ===== Animated pulse dots (respects prefers-reduced-motion) ===== */}
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .vol-pulse-1 { animation: vol-pulse 3s ease-in-out infinite; }
          .vol-pulse-2 { animation: vol-pulse 3s ease-in-out 0.4s infinite; }
          .vol-pulse-3 { animation: vol-pulse 3s ease-in-out 0.8s infinite; }
          .vol-pulse-4 { animation: vol-pulse 3s ease-in-out 1.2s infinite; }
        }
        @keyframes vol-pulse {
          0%, 100% { opacity: 0.2; r: 2.5; }
          50% { opacity: 0.8; r: 4; }
        }
      `}</style>
      <circle
        className="vol-pulse-1"
        cx="170"
        cy="150"
        r="2.5"
        fill="var(--color-primary)"
        opacity="0.2"
      />
      <circle
        className="vol-pulse-2"
        cx="310"
        cy="150"
        r="2.5"
        fill="var(--color-primary)"
        opacity="0.2"
      />
      <circle
        className="vol-pulse-3"
        cx="170"
        cy="290"
        r="2.5"
        fill="var(--color-primary)"
        opacity="0.2"
      />
      <circle
        className="vol-pulse-4"
        cx="310"
        cy="290"
        r="2.5"
        fill="var(--color-primary)"
        opacity="0.2"
      />
    </svg>
  );
}