import { IconArrowRight, IconArrowDown } from "@tabler/icons-react";

export function Hero(): React.JSX.Element {
  return (
    <section
      aria-label="Hero"
      className="relative w-full overflow-hidden bg-background"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
        {/* Left column — editorial copy */}
        <div className="flex flex-col gap-6 lg:gap-8">
          <h1 className="font-heading text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-[64px] lg:leading-[1.1]">
            Food relief works better when everyone is connected
          </h1>
          <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            A centralized platform that brings NGOs, volunteers, donors, and
            beneficiaries together — so resources reach the right people at the
            right time, without duplication or delay.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <a
              href="/signup"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Get Started
              <IconArrowRight size={18} aria-hidden="true" />
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-1.5 text-base font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              See how it works
              <IconArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right column — SVG composition */}
        <div className="flex items-center justify-center lg:justify-end" aria-hidden="true">
          <StakeholderComposition />
        </div>
      </div>
    </section>
  );
}

/**
 * Purposeful SVG composition showing four connected stakeholders
 * (donor, NGO, volunteer, beneficiary) with food/resource icons.
 * Drawn with primary green/teal and neutral tones.
 * Respects prefers-reduced-motion.
 */
function StakeholderComposition() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 560 420"
      width="560"
      height="420"
      className="h-auto w-full max-w-[560px]"
      fill="none"
      role="img"
      aria-label="Connected stakeholders: donor, NGO, volunteer, and beneficiary working together"
    >
      {/* ===== Connecting lines (neutral) ===== */}
      <g stroke="var(--color-border)" strokeWidth="2" strokeDasharray="6 4" opacity="0.7">
        {/* Donor → NGO */}
        <line x1="280" y1="70" x2="280" y2="160" />
        {/* NGO → Volunteer */}
        <line x1="280" y1="210" x2="140" y2="310" />
        {/* NGO → Beneficiary */}
        <line x1="280" y1="210" x2="420" y2="310" />
        {/* Volunteer → Beneficiary (horizontal collaboration) */}
        <line x1="170" y1="340" x2="390" y2="340" />
      </g>

      {/* ===== Donor node (top center) ===== */}
      <g>
        {/* Circle background */}
        <circle cx="280" cy="50" r="32" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* Person icon — simplified head + shoulders */}
        <circle cx="280" cy="40" r="8" fill="var(--color-foreground)" opacity="0.7" />
        <path d="M264 62 Q264 52 280 52 Q296 52 296 62" fill="var(--color-foreground)" opacity="0.7" />
        {/* Food box icon above */}
        <rect x="268" y="16" width="24" height="16" rx="2" fill="var(--color-primary)" opacity="0.85" />
        <line x1="274" y1="16" x2="274" y2="32" stroke="var(--color-primary-foreground)" strokeWidth="1" opacity="0.5" />
        <line x1="286" y1="16" x2="286" y2="32" stroke="var(--color-primary-foreground)" strokeWidth="1" opacity="0.5" />
        {/* Label */}
        <text x="280" y="100" textAnchor="middle" className="text-xs" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="12">
          Donor
        </text>
      </g>

      {/* ===== NGO node (center) ===== */}
      <g>
        <circle cx="280" cy="190" r="40" fill="var(--color-primary)" opacity="0.12" stroke="var(--color-primary)" strokeWidth="2" />
        {/* Building / org icon */}
        <rect x="260" y="178" width="40" height="24" rx="2" fill="var(--color-primary)" opacity="0.85" />
        <rect x="266" y="184" width="10" height="10" rx="1" fill="var(--color-primary-foreground)" opacity="0.6" />
        <rect x="284" y="184" width="10" height="10" rx="1" fill="var(--color-primary-foreground)" opacity="0.6" />
        <rect x="275" y="184" width="10" height="10" rx="1" fill="var(--color-primary-foreground)" opacity="0.6" />
        {/* Label */}
        <text x="280" y="248" textAnchor="middle" className="text-xs font-semibold" fill="var(--color-primary)" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600">
          NGO
        </text>
      </g>

      {/* ===== Volunteer node (bottom left) ===== */}
      <g>
        <circle cx="120" cy="330" r="32" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* Person icon */}
        <circle cx="120" cy="320" r="8" fill="var(--color-foreground)" opacity="0.7" />
        <path d="M104 342 Q104 332 120 332 Q136 332 136 342" fill="var(--color-foreground)" opacity="0.7" />
        {/* Helping hand / heart */}
        <path
          d="M108 310 C108 306 112 304 114 306 L116 308 L118 306 C120 304 124 306 124 310 C124 314 116 318 116 318 C116 318 108 314 108 310Z"
          fill="var(--color-primary)"
          opacity="0.7"
          transform="translate(0 -2) scale(0.9)"
        />
        {/* Label */}
        <text x="120" y="380" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="12">
          Volunteer
        </text>
      </g>

      {/* ===== Beneficiary node (bottom right) ===== */}
      <g>
        <circle cx="440" cy="330" r="32" fill="var(--color-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
        {/* Person icon */}
        <circle cx="440" cy="320" r="8" fill="var(--color-foreground)" opacity="0.7" />
        <path d="M424 342 Q424 332 440 332 Q456 332 456 342" fill="var(--color-foreground)" opacity="0.7" />
        {/* Resource / plate icon */}
        <ellipse cx="440" cy="310" rx="14" ry="5" fill="var(--color-primary)" opacity="0.6" />
        <ellipse cx="440" cy="308" rx="10" ry="3.5" fill="var(--color-primary)" opacity="0.85" />
        {/* Label */}
        <text x="440" y="380" textAnchor="middle" fill="var(--color-muted-foreground)" fontFamily="var(--font-sans)" fontSize="12">
          Beneficiary
        </text>
      </g>

      {/* ===== Resource flow arrows (small, on connecting lines) ===== */}
      <g fill="var(--color-primary)" opacity="0.6">
        {/* Donor → NGO arrow */}
        <polygon points="280,145 275,155 285,155" />
        {/* NGO → Volunteer arrow */}
        <polygon points="195,285 185,280 185,290" />
        {/* NGO → Beneficiary arrow */}
        <polygon points="365,285 375,280 375,290" />
      </g>

      {/* ===== Animated pulse dots (respects prefers-reduced-motion) ===== */}
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .pulse-dot-1 { animation: pulse-dot 2.5s ease-in-out infinite; }
          .pulse-dot-2 { animation: pulse-dot 2.5s ease-in-out 0.6s infinite; }
          .pulse-dot-3 { animation: pulse-dot 2.5s ease-in-out 1.2s infinite; }
        }
        @keyframes pulse-dot {
          0%, 100% { opacity: 0.3; r: 3; }
          50% { opacity: 0.9; r: 5; }
        }
      `}</style>
      <circle className="pulse-dot-1" cx="280" cy="130" r="3" fill="var(--color-primary)" opacity="0.3" />
      <circle className="pulse-dot-2" cx="210" cy="270" r="3" fill="var(--color-primary)" opacity="0.3" />
      <circle className="pulse-dot-3" cx="350" cy="270" r="3" fill="var(--color-primary)" opacity="0.3" />
    </svg>
  );
}