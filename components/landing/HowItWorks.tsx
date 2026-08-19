import {
  IconBasket,
  IconGift,
  IconBuildingWarehouse,
  IconPackage,
  IconUserHeart,
  IconArrowsSplit,
  IconReportSearch,
} from "@tabler/icons-react";

interface Step {
  icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }>;
  label: string;
  description: string;
}

const steps: Step[] = [
  {
    icon: IconBasket,
    label: "Donors Post",
    description:
      "Restaurants and locals submit extra food with simple pickup details. No complex accounts needed.",
  },
  {
    icon: IconGift,
    label: "Live Listing",
    description:
      "Donations are instantly visible to verified NGO partners in that exact geographic area.",
  },
  {
    icon: IconBuildingWarehouse,
    label: "NGO Claims",
    description:
      "An approved NGO claims the pickup. The batch locks to prevent multiple trucks arriving.",
  },
  {
    icon: IconPackage,
    label: "Inventory Log",
    description:
      "Once collected, the food is logged into the NGO's internal inventory as an available resource.",
  },
  {
    icon: IconUserHeart,
    label: "Priority Match",
    description:
      "The platform surfaces eligible beneficiary families based on urgency and previous aid records.",
  },
  {
    icon: IconArrowsSplit,
    label: "Human Call",
    description:
      "The NGO coordinator reviews recommendations and confirms the distribution locally.",
  },
  {
    icon: IconReportSearch,
    label: "Clear Outcome",
    description:
      "Every allocation is recorded securely. Donors and NGOs know exactly where resources went.",
  },
];

export function HowItWorks(): React.JSX.Element {
  return (
    <section
      id="how-it-works"
      aria-label="How it works"
      className="w-full bg-muted/60 border-t border-border"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        {/* Section header */}
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            How the entire loop works
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            From donor pickup to community distribution. A single clean workflow that keeps everyone on the same page.
          </p>
        </div>

        {/* Desktop: horizontal flow with SVG connections */}
        <div className="mt-16 hidden xl:block">
          <HorizontalFlow />
        </div>

        {/* Mobile / Tablet: vertical stacked flow */}
        <div className="mt-12 xl:hidden max-w-2xl mx-auto">
          <VerticalFlow />
        </div>
      </div>
    </section>
  );
}

/** Desktop horizontal flow: icons in a row connected by SVG lines and arrows. */
function HorizontalFlow() {
  return (
    <div className="relative">
      {/* SVG connecting layer */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Horizontal backbone line */}
        <line
          x1="85"
          y1="100"
          x2="1115"
          y2="100"
          stroke="var(--color-border)"
          strokeWidth="2"
          strokeDasharray="8 5"
          opacity="0.6"
        />

        {/* Arrowheads between each pair of nodes */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const cx = 85 + i * 171.67 + 85.83;
          return (
            <polygon
              key={i}
              points={`${cx + 60},95 ${cx + 72},100 ${cx + 60},105`}
              fill="var(--color-primary)"
              opacity="0.5"
            />
          );
        })}

        {/* Subtle pulse dots along the backbone */}
        <style>{`
          @media (prefers-reduced-motion: no-preference) {
            .hw-pulse-0 { animation: hw-pulse 3s ease-in-out infinite; }
            .hw-pulse-1 { animation: hw-pulse 3s ease-in-out 0.4s infinite; }
            .hw-pulse-2 { animation: hw-pulse 3s ease-in-out 0.8s infinite; }
            .hw-pulse-3 { animation: hw-pulse 3s ease-in-out 1.2s infinite; }
            .hw-pulse-4 { animation: hw-pulse 3s ease-in-out 1.6s infinite; }
            .hw-pulse-5 { animation: hw-pulse 3s ease-in-out 2.0s infinite; }
          }
          @keyframes hw-pulse {
            0%, 100% { opacity: 0.2; r: 3; }
            50% { opacity: 0.7; r: 5; }
          }
        `}</style>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const cx = 85 + i * 171.67 + 85.83 + 30;
          return (
            <circle
              key={i}
              className={`hw-pulse-${i}`}
              cx={cx}
              cy="100"
              r="3"
              fill="var(--color-primary)"
              opacity="0.2"
            />
          );
        })}
      </svg>

      {/* Icon cards row */}
      <div className="relative grid grid-cols-7 gap-0">
        {steps.map((step, i) => (
          <div
            key={step.label}
            className="flex flex-col items-center gap-3 px-1 text-center"
          >
            {/* Step number badge */}
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {i + 1}
            </span>

            {/* Icon circle */}
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-border bg-card">
              <step.icon size={26} className="text-primary" aria-hidden />
            </div>

            {/* Label */}
            <span className="font-heading text-sm font-semibold leading-tight text-foreground">
              {step.label}
            </span>

            {/* Description */}
            <p className="text-xs leading-relaxed text-muted-foreground">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mobile vertical flow: stacked cards with connecting vertical SVG lines. */
function VerticalFlow() {
  return (
    <div className="relative flex flex-col gap-0">
      {/* SVG vertical connector */}
      <svg
        className="absolute left-[30px] top-0 h-full"
        width="4"
        viewBox="0 0 4 100"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line
          x1="2"
          y1="0"
          x2="2"
          y2="100"
          stroke="var(--color-border)"
          strokeWidth="2"
          strokeDasharray="6 4"
          opacity="0.6"
        />
      </svg>

      {steps.map((step, i) => (
        <div key={step.label} className="relative flex gap-5 pb-10 last:pb-0">
          {/* Connector dot on the vertical line */}
          <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-border bg-card">
            <step.icon size={28} className="text-primary" aria-hidden />
          </div>

          {/* Content */}
          <div className="flex flex-col gap-1.5 pt-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <span className="font-heading text-base font-semibold leading-tight text-foreground">
                {step.label}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {step.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}