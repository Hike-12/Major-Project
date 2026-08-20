import { IconBrain, IconUsers, IconShieldCheck } from "@tabler/icons-react";

interface AiTheme {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const themes: AiTheme[] = [
  {
    icon: IconBrain,
    title: "Urgency-Based Ranking",
    description:
      "Calculates urgency based on family size, days since last relief kit, and emergency flags so coordinators see who needs help first.",
  },
  {
    icon: IconUsers,
    title: "Batch & Route Recommendations",
    description:
      "Suggests the most efficient food allocation pairings between incoming donations, active centres, and recipient clusters.",
  },
  {
    icon: IconShieldCheck,
    title: "100% Human Approval",
    description:
      "The system only offers recommendations with clear reasoning. Ground coordinators review, adjust, and make the final decision every time.",
  },
];

export function AiSection(): React.JSX.Element {
  return (
    <section
      id="about"
      aria-label="AI-assisted decision support"
      className="w-full bg-foreground text-background"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
        <div className="flex flex-col items-center gap-12 lg:gap-16">
          {/* Header */}
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              AI that assists, not replaces human judgment
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-background/70 sm:text-lg">
              We use smart algorithms to calculate distance, sort priority queues, and
              flag urgent needs. But real humans make the final call on where every meal
              goes.
            </p>
          </div>

          {/* Refined Purposeful SVG: decision-support visual */}
          <div className="flex items-center justify-center" aria-hidden="true">
            <DecisionSupportVisual />
          </div>

          {/* Three-column theme cards */}
          <div className="grid w-full gap-6 sm:grid-cols-3">
            {themes.map((theme) => (
              <div
                key={theme.title}
                className="flex flex-col gap-3 rounded-md border border-background/15 bg-background/5 p-6 text-left"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/20 text-primary">
                  <theme.icon size={22} aria-hidden />
                </div>
                <h3 className="font-heading text-base font-bold leading-tight">
                  {theme.title}
                </h3>
                <p className="text-sm leading-relaxed text-background/70">
                  {theme.description}
                </p>
              </div>
            ))}
          </div>

          {/* Closing note */}
          <p className="max-w-xl text-center text-xs leading-relaxed text-background/60">
            Technology handles the heavy data crunching so field teams can focus on real
            people and real community relationships.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * Refined SVG visual representing AI-assisted decision support:
 * An AI data engine calculating priority signals and cleanly surfacing
 * recommendations to an NGO coordinator who makes the verified human decision.
 */
function DecisionSupportVisual() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 580 250"
      width="580"
      height="250"
      className="h-auto w-full max-w-[580px]"
      fill="none"
      role="img"
      aria-label="AI system calculating recommendations and handing them to a human decision maker"
    >
      {/* ===== Left side: AI Data Engine ===== */}
      <g>
        {/* System container */}
        <rect
          x="20"
          y="50"
          width="200"
          height="130"
          rx="6"
          fill="var(--color-primary)"
          opacity="0.15"
          stroke="var(--color-primary)"
          strokeWidth="1.5"
        />

        {/* Header bar */}
        <rect
          x="20"
          y="50"
          width="200"
          height="28"
          rx="6"
          fill="var(--color-primary)"
          opacity="0.25"
        />
        <circle cx="36" cy="64" r="4" fill="var(--color-primary)" />
        <circle cx="48" cy="64" r="4" fill="var(--color-primary)" opacity="0.6" />
        <circle cx="60" cy="64" r="4" fill="var(--color-primary)" opacity="0.4" />
        <text
          x="125"
          y="68"
          textAnchor="middle"
          fill="var(--color-background)"
          fontFamily="var(--font-sans)"
          fontSize="11"
          fontWeight="600"
        >
          Groq AI Decision Engine
        </text>

        {/* Data processing rows */}
        <rect
          x="36"
          y="90"
          width="110"
          height="6"
          rx="3"
          fill="var(--color-primary)"
          opacity="0.8"
        />
        <rect
          x="156"
          y="90"
          width="48"
          height="6"
          rx="3"
          fill="var(--color-background)"
          opacity="0.2"
        />

        <rect
          x="36"
          y="106"
          width="90"
          height="6"
          rx="3"
          fill="var(--color-primary)"
          opacity="0.65"
        />
        <rect
          x="136"
          y="106"
          width="68"
          height="6"
          rx="3"
          fill="var(--color-background)"
          opacity="0.2"
        />

        <rect
          x="36"
          y="122"
          width="130"
          height="6"
          rx="3"
          fill="var(--color-primary)"
          opacity="0.75"
        />
        <rect
          x="176"
          y="122"
          width="28"
          height="6"
          rx="3"
          fill="var(--color-background)"
          opacity="0.2"
        />

        <rect
          x="36"
          y="138"
          width="75"
          height="6"
          rx="3"
          fill="var(--color-primary)"
          opacity="0.55"
        />
        <rect
          x="121"
          y="138"
          width="83"
          height="6"
          rx="3"
          fill="var(--color-background)"
          opacity="0.2"
        />

        <rect
          x="36"
          y="154"
          width="105"
          height="6"
          rx="3"
          fill="var(--color-primary)"
          opacity="0.7"
        />
        <rect
          x="151"
          y="154"
          width="53"
          height="6"
          rx="3"
          fill="var(--color-background)"
          opacity="0.2"
        />
      </g>

      {/* ===== Center: Recommendation flow arrow ===== */}
      <g>
        <line
          x1="230"
          y1="115"
          x2="330"
          y2="115"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeDasharray="5 3"
          opacity="0.7"
        />
        <polygon
          points="330,109 342,115 330,121"
          fill="var(--color-primary)"
          opacity="0.85"
        />

        <rect
          x="245"
          y="94"
          width="72"
          height="18"
          rx="4"
          fill="var(--color-background)"
          opacity="0.1"
        />
        <text
          x="281"
          y="107"
          textAnchor="middle"
          fill="var(--color-primary)"
          fontFamily="var(--font-sans)"
          fontSize="10"
          fontWeight="600"
        >
          Priority Data
        </text>
      </g>

      {/* ===== Right side: Human decision maker ===== */}
      <g>
        <rect
          x="350"
          y="50"
          width="210"
          height="130"
          rx="6"
          fill="var(--color-background)"
          opacity="0.08"
          stroke="var(--color-background)"
          strokeWidth="1.5"
        />

        {/* Header bar */}
        <rect
          x="350"
          y="50"
          width="210"
          height="28"
          rx="6"
          fill="var(--color-background)"
          opacity="0.12"
        />
        <text
          x="455"
          y="68"
          textAnchor="middle"
          fill="var(--color-background)"
          fontFamily="var(--font-sans)"
          fontSize="11"
          fontWeight="600"
        >
          NGO Coordinator Review
        </text>

        {/* Human review card item 1 */}
        <rect
          x="366"
          y="88"
          width="130"
          height="24"
          rx="4"
          fill="var(--color-background)"
          opacity="0.1"
        />
        <rect
          x="374"
          y="96"
          width="60"
          height="8"
          rx="2"
          fill="var(--color-background)"
          opacity="0.6"
        />
        <circle cx="512" cy="100" r="8" fill="var(--color-primary)" opacity="0.9" />
        <path
          d="M508 100 L511 103 L516 97"
          stroke="var(--color-primary-foreground)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Human review card item 2 */}
        <rect
          x="366"
          y="118"
          width="130"
          height="24"
          rx="4"
          fill="var(--color-background)"
          opacity="0.1"
        />
        <rect
          x="374"
          y="126"
          width="75"
          height="8"
          rx="2"
          fill="var(--color-background)"
          opacity="0.6"
        />
        <circle cx="512" cy="130" r="8" fill="var(--color-primary)" opacity="0.9" />
        <path
          d="M508 130 L511 133 L516 127"
          stroke="var(--color-primary-foreground)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Verification badge */}
        <rect
          x="366"
          y="150"
          width="178"
          height="18"
          rx="3"
          fill="var(--color-primary)"
          opacity="0.15"
        />
        <text
          x="455"
          y="163"
          textAnchor="middle"
          fill="var(--color-primary)"
          fontFamily="var(--font-sans)"
          fontSize="10"
          fontWeight="600"
        >
          Verified Human Confirmation
        </text>
      </g>

      {/* ===== Bottom subtext ===== */}
      <text
        x="290"
        y="215"
        textAnchor="middle"
        fill="var(--color-background)"
        fontFamily="var(--font-sans)"
        fontSize="12"
        opacity="0.5"
      >
        Algorithms calculate and recommend. Human coordinators decide.
      </text>
    </svg>
  );
}
