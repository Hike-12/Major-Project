import {
  IconBrain,
  IconUsers,
  IconArrowRight,
} from "@tabler/icons-react";

interface AiTheme {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const themes: AiTheme[] = [
  {
    icon: IconBrain,
    title: "Prioritization",
    description:
      "The platform ranks beneficiaries by urgency, proximity, and recent assistance history so your team sees who needs help first — not a raw list of names.",
  },
  {
    icon: IconUsers,
    title: "Recommendations",
    description:
      "AI surfaces suggested allocations based on available resources and beneficiary needs. Every recommendation is transparent about why it was made.",
  },
  {
    icon: IconArrowRight,
    title: "Decision support",
    description:
      "The system provides context, not commands. Your team reviews the recommendations, applies on-the-ground knowledge, and makes the final call — every time.",
  },
];

export function AiSection(): React.JSX.Element {
  return (
    <section
      id="about"
      aria-label="AI-assisted decision support"
      className="w-full bg-foreground text-background"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        {/* ================================================================ */}
        {/* Centered layout: editorial header + visual + three-column themes  */}
        {/* ================================================================ */}
        <div className="flex flex-col items-center gap-12 lg:gap-16">
          {/* Header */}
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              AI that supports, not replaces
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-background/70 sm:text-lg">
              The platform uses machine intelligence to surface what matters —
              urgency, proximity, availability — but every allocation decision
              stays in human hands, where it belongs.
            </p>
          </div>

          {/* Purposeful SVG — decision-support visual */}
          <div className="flex items-center justify-center" aria-hidden="true">
            <DecisionSupportVisual />
          </div>

          {/* Three-column theme cards */}
          <div className="grid w-full gap-6 sm:grid-cols-3">
            {themes.map((theme) => (
              <div
                key={theme.title}
                className="flex flex-col gap-4 rounded-lg border border-background/15 bg-background/5 p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/20 text-primary">
                  <theme.icon size={22} aria-hidden />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="font-heading text-base font-semibold leading-tight">
                    {theme.title}
                  </span>
                  <p className="text-sm leading-relaxed text-background/60">
                    {theme.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Closing note */}
          <p className="max-w-lg text-center text-sm leading-relaxed text-background/50">
            AI assistance is a tool for the people doing the work — not a
            replacement for their judgment, experience, or accountability.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * SVG composition representing AI-assisted decision support:
 * a central human figure reviewing structured data surfaced by an
 * AI system, with a clear handoff from machine to human.
 * Respects prefers-reduced-motion.
 */
function DecisionSupportVisual() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 560 240"
      width="560"
      height="240"
      className="h-auto w-full max-w-[560px]"
      fill="none"
      role="img"
      aria-label="AI system surfacing structured data to a human decision-maker"
    >
      {/* ===== Left side: AI / data system ===== */}
      <g>
        {/* System box */}
        <rect
          x="30"
          y="60"
          width="180"
          height="120"
          rx="8"
          fill="var(--color-primary)"
          opacity="0.12"
          stroke="var(--color-primary)"
          strokeWidth="1.5"
        />

        {/* Data rows inside the box */}
        <rect x="50" y="80" width="100" height="6" rx="3" fill="var(--color-primary)" opacity="0.4" />
        <rect x="50" y="94" width="80" height="6" rx="3" fill="var(--color-primary)" opacity="0.3" />
        <rect x="50" y="108" width="110" height="6" rx="3" fill="var(--color-primary)" opacity="0.4" />
        <rect x="50" y="122" width="70" height="6" rx="3" fill="var(--color-primary)" opacity="0.25" />
        <rect x="50" y="136" width="95" height="6" rx="3" fill="var(--color-primary)" opacity="0.35" />
        <rect x="50" y="150" width="60" height="6" rx="3" fill="var(--color-primary)" opacity="0.2" />

        {/* AI label */}
        <text
          x="120"
          y="50"
          textAnchor="middle"
          fill="var(--color-primary)"
          fontFamily="var(--font-sans)"
          fontSize="12"
          fontWeight="600"
        >
          AI Analysis
        </text>
      </g>

      {/* ===== Connecting arrow from AI to human ===== */}
      <g>
        {/* Arrow shaft */}
        <line
          x1="220"
          y1="120"
          x2="310"
          y2="120"
          stroke="var(--color-primary)"
          strokeWidth="2"
          opacity="0.5"
        />
        {/* Arrowhead */}
        <polygon
          points="310,114 322,120 310,126"
          fill="var(--color-primary)"
          opacity="0.5"
        />

        {/* Data packets flowing along the arrow */}
        <style>{`
          @media (prefers-reduced-motion: no-preference) {
            .ai-packet-1 { animation: ai-flow 2.5s ease-in-out infinite; }
            .ai-packet-2 { animation: ai-flow 2.5s ease-in-out 0.8s infinite; }
            .ai-packet-3 { animation: ai-flow 2.5s ease-in-out 1.6s infinite; }
          }
          @keyframes ai-flow {
            0% { opacity: 0.1; transform: translateX(0); }
            50% { opacity: 0.7; transform: translateX(0); }
            100% { opacity: 0.1; transform: translateX(0); }
          }
        `}</style>
        <rect
          className="ai-packet-1"
          x="235"
          y="114"
          width="8"
          height="4"
          rx="2"
          fill="var(--color-primary)"
          opacity="0.1"
        />
        <rect
          className="ai-packet-2"
          x="260"
          y="118"
          width="8"
          height="4"
          rx="2"
          fill="var(--color-primary)"
          opacity="0.1"
        />
        <rect
          className="ai-packet-3"
          x="285"
          y="114"
          width="8"
          height="4"
          rx="2"
          fill="var(--color-primary)"
          opacity="0.1"
        />

        {/* Label on the arrow */}
        <text
          x="265"
          y="108"
          textAnchor="middle"
          fill="var(--color-primary)"
          fontFamily="var(--font-sans)"
          fontSize="10"
          opacity="0.6"
        >
          surfaces
        </text>
      </g>

      {/* ===== Right side: human decision-maker ===== */}
      <g>
        {/* Human figure — simplified person at a desk/tablet */}
        {/* Desk surface */}
        <rect
          x="340"
          y="150"
          width="180"
          height="4"
          rx="2"
          fill="var(--color-background)"
          opacity="0.15"
        />

        {/* Screen / tablet the human is looking at */}
        <rect
          x="380"
          y="100"
          width="80"
          height="50"
          rx="4"
          fill="var(--color-background)"
          opacity="0.08"
          stroke="var(--color-background)"
          strokeWidth="1"
        />
        {/* Screen content — simplified data */}
        <rect x="390" y="110" width="40" height="4" rx="2" fill="var(--color-background)" opacity="0.15" />
        <rect x="390" y="118" width="30" height="4" rx="2" fill="var(--color-background)" opacity="0.1" />
        <rect x="390" y="126" width="50" height="4" rx="2" fill="var(--color-background)" opacity="0.15" />
        <rect x="390" y="134" width="25" height="4" rx="2" fill="var(--color-background)" opacity="0.08" />

        {/* Person — head and shoulders */}
        <circle cx="420" cy="82" r="12" fill="var(--color-background)" opacity="0.2" />
        <path
          d="M396 110 Q396 94 420 94 Q444 94 444 110"
          fill="var(--color-background)"
          opacity="0.15"
        />

        {/* Checkmark — human decision */}
        <path
          d="M470 108 L476 114 L486 104"
          stroke="var(--color-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
        />

        {/* Human label */}
        <text
          x="420"
          y="180"
          textAnchor="middle"
          fill="var(--color-background)"
          fontFamily="var(--font-sans)"
          fontSize="12"
          fontWeight="600"
          opacity="0.5"
        >
          Human Decision
        </text>
      </g>

      {/* ===== Bottom caption ===== */}
      <text
        x="280"
        y="220"
        textAnchor="middle"
        fill="var(--color-background)"
        fontFamily="var(--font-sans)"
        fontSize="11"
        opacity="0.35"
      >
        The system recommends. You decide.
      </text>
    </svg>
  );
}