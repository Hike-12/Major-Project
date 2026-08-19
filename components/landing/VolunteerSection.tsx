import Image from "next/image";
import {
  IconSearch,
  IconClipboardCheck,
  IconBuildingCommunity,
  IconMapPinHeart,
  IconArrowRight,
  IconUsers,
} from "@tabler/icons-react";

interface VolunteerTheme {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}

const themes: VolunteerTheme[] = [
  {
    icon: IconSearch,
    title: "Find Local Weekend Drives",
    description:
      "Browse active food packaging and distribution drives near your area. Filter by location and schedule.",
  },
  {
    icon: IconClipboardCheck,
    title: "One-Click Registration",
    description:
      "Sign up for drives easily. Get instant updates on meetup timings, location coordinates, and what to bring.",
  },
  {
    icon: IconBuildingCommunity,
    title: "Work with Verified NGOs",
    description:
      "Connect with genuine grassroots organizations doing verified work in slums, community kitchens, and shelters.",
  },
  {
    icon: IconMapPinHeart,
    title: "See the Tangible Outcome",
    description:
      "Follow the real impact of the drives you supported, with full visibility on where relief supplies reached.",
  },
];

export function VolunteerSection(): React.JSX.Element {
  return (
    <section
      id="volunteers"
      aria-label="For volunteers"
      className="w-full bg-background border-t border-border"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: Authentic documentary photo */}
          <div className="relative flex items-center justify-center lg:justify-start order-last lg:order-first">
            <div className="relative w-full max-w-[500px] overflow-hidden rounded-md border border-border bg-card shadow-sm">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/images/volunteers-action.jpg"
                  alt="Young college volunteers happily packing and handing out food packets at a community food drive"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 500px"
                />
              </div>
              <div className="flex items-center justify-between border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <IconUsers size={16} className="text-primary" /> Community Volunteers
                </span>
                <span>Active City Drives</span>
              </div>
            </div>
          </div>

          {/* Right: editorial copy + theme cards */}
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Show up, lend a hand, see the real difference
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                Volunteers make ground relief possible. Whether you have two hours on a Sunday or want to lead local food drives, connect directly with NGOs that need hands right now.
              </p>
            </div>

            {/* Theme cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {themes.map((theme) => (
                <div
                  key={theme.title}
                  className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 text-left transition-all hover:border-primary/40 hover:shadow-xs"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <theme.icon size={18} aria-hidden />
                  </div>
                  <h3 className="font-heading text-sm font-bold leading-tight text-foreground">
                    {theme.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {theme.description}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-2">
              <a
                href="/volunteer-onboarding"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Join as a Volunteer
                <IconArrowRight size={18} aria-hidden="true" />
              </a>
              <p className="mt-2 text-xs text-muted-foreground">
                Quick profile setup. Pick up drives according to your location and free schedule.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}