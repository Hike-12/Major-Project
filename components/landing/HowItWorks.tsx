import {
  IconBasket,
  IconBuildingWarehouse,
  IconPackage,
  IconUserHeart,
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
    label: "Donation Posted",
    description:
      "Donors submit extra food with simple pickup details. Instantly visible to verified local NGOs.",
  },
  {
    icon: IconBuildingWarehouse,
    label: "NGO Claims",
    description:
      "An approved NGO claims the pickup. The batch locks to prevent multiple trucks from arriving.",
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
      "Platform surfaces eligible families based on urgency. The coordinator reviews and confirms.",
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
      className="w-full bg-background border-t border-border/40"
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
        <div className="mt-20 hidden lg:block">
          <HorizontalFlow />
        </div>

        {/* Mobile / Tablet: vertical stacked flow */}
        <div className="mt-12 lg:hidden max-w-xl mx-auto">
          <VerticalFlow />
        </div>
      </div>
    </section>
  );
}

/** Desktop horizontal flow: clean timeline layout without noise. */
function HorizontalFlow() {
  return (
    <div className="relative">
      {/* Clean SVG connecting line (no arrows or pulses, just a solid elegant track) */}
      <svg
        className="absolute inset-0 h-full w-full pointer-events-none"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line
          x1="120"
          y1="32"
          x2="1080"
          y2="32"
          stroke="var(--color-border)"
          strokeWidth="2"
          strokeDasharray="6 6"
          className="opacity-60"
        />
      </svg>

      {/* 5-step grid layout allows much better text wrapping and spacing */}
      <div className="relative grid grid-cols-5 gap-6">
        {steps.map((step, i) => (
          <div
            key={step.label}
            className="flex flex-col items-center gap-5 text-center"
          >
            {/* Clean Icon circle sitting on the line */}
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-border/60 bg-card shadow-sm text-primary transition-transform hover:scale-105">
              <step.icon size={28} aria-hidden />
            </div>

            <div className="flex flex-col gap-2 pt-2 px-2">
              <span className="font-heading text-[16px] font-bold leading-tight text-foreground">
                {i + 1}. {step.label}
              </span>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mobile vertical flow: clean stacked cards */
function VerticalFlow() {
  return (
    <div className="relative flex flex-col gap-0">
      {/* SVG vertical connector */}
      <svg
        className="absolute left-[31px] top-0 h-full pointer-events-none"
        width="2"
        viewBox="0 0 2 100"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line
          x1="1"
          y1="0"
          x2="1"
          y2="100"
          stroke="var(--color-border)"
          strokeWidth="2"
          strokeDasharray="6 6"
          className="opacity-60"
        />
      </svg>

      {steps.map((step, i) => (
        <div key={step.label} className="relative flex gap-6 pb-12 last:pb-0">
          {/* Connector dot on the vertical line */}
          <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card shadow-sm text-primary">
            <step.icon size={28} aria-hidden />
          </div>

          {/* Content */}
          <div className="flex flex-col gap-1.5 pt-2">
            <span className="font-heading text-base font-bold leading-tight text-foreground">
              {i + 1}. {step.label}
            </span>
            <p className="text-sm leading-relaxed text-muted-foreground mt-1">
              {step.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}