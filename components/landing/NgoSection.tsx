import Image from "next/image";
import {
  IconUsersGroup,
  IconClipboardList,
  IconHeartHandshake,
  IconPackageExport,
  IconArrowsExchange,
  IconReportSearch,
  IconArrowRight,
  IconShieldCheck,
} from "@tabler/icons-react";

interface NgoFocus {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const focusAreas: NgoFocus[] = [
  {
    icon: IconClipboardList,
    title: "Live Inventory & Supplies",
    description:
      "Keep track of incoming meals, dry rations, and storage capacity without manual spreadsheet juggling.",
  },
  {
    icon: IconUsersGroup,
    title: "Beneficiary History & Duplicate Warnings",
    description:
      "Register families securely and get instant alerts if someone received similar relief recently from a partner NGO.",
  },
  {
    icon: IconHeartHandshake,
    title: "Volunteer Coordination",
    description:
      "Post volunteer drives, set attendance limits, and review registrations so you always have the right team on site.",
  },
  {
    icon: IconPackageExport,
    title: "Fast Donation Claiming",
    description:
      "Browse available food donations submitted by restaurants and caterers, claim batches instantly, and dispatch pickups.",
  },
  {
    icon: IconArrowsExchange,
    title: "Network Resource Sharing",
    description:
      "Got excess meals expiring tonight? Route them to another verified NGO in the network before food goes to waste.",
  },
  {
    icon: IconReportSearch,
    title: "Transparent Audit Logs",
    description:
      "Every batch claimed and every family assisted is logged automatically for clean documentation and donor reporting.",
  },
];

export function NgoSection(): React.JSX.Element {
  return (
    <section
      id="ngos"
      aria-label="For NGOs"
      className="w-full bg-muted/60 border-t border-border"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: editorial copy + focus list */}
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Built for how ground teams actually get work done
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                NGO work is intense and fast-paced. Our platform gives your team simple, rock-solid tools to coordinate volunteers, manage supplies, and share surplus.
              </p>
            </div>

            {/* Focus areas */}
            <div className="grid gap-4 sm:grid-cols-2">
              {focusAreas.map((focus) => (
                <div
                  key={focus.title}
                  className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 text-left transition-all hover:border-primary/40 hover:shadow-xs"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <focus.icon size={18} aria-hidden />
                  </div>
                  <h3 className="font-heading text-sm font-bold leading-tight text-foreground">
                    {focus.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {focus.description}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-2">
              <a
                href="/ngo-onboarding"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Register Your NGO
                <IconArrowRight size={18} aria-hidden="true" />
              </a>
              <p className="mt-2 text-xs text-muted-foreground">
                Free onboarding. Every NGO is verified by our admin team before going live on the platform.
              </p>
            </div>
          </div>

          {/* Right: Authentic documentary photo */}
          <div className="relative flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-[500px] overflow-hidden rounded-md border border-border bg-card shadow-sm">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/images/ngo-hub.jpg"
                  alt="NGO coordinators and volunteers organizing food relief supplies in a distribution center"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 500px"
                />
              </div>
              <div className="flex items-center justify-between border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <IconShieldCheck size={16} className="text-primary" /> Verified NGO Inventory
                </span>
                <span>Active Distribution</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}