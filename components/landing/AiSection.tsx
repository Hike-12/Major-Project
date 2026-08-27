import { IconBrain, IconUsers, IconShieldCheck } from "@tabler/icons-react";
import { DecisionSupportVisual } from "./DecisionSupportVisual";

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
