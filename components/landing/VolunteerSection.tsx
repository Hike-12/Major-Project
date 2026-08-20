import Image from "next/image";
import { IconSearch, IconClipboardCheck, IconArrowRight } from "@tabler/icons-react";

export function VolunteerSection(): React.JSX.Element {
  return (
    <section
      id="volunteers"
      aria-label="For volunteers"
      className="w-full bg-card border-t border-border/40"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          {/* Left: Clean Photographic Composition */}
          <div className="order-last relative flex justify-center lg:order-first lg:justify-start">
            <div className="relative w-full max-w-[500px]">
              {/* Background accent layer */}
              <div className="absolute -inset-4 rounded-md bg-muted/30 sm:-inset-6 -z-10" />

              {/* Main Photograph */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md shadow-sm border border-border/40">
                <Image
                  src="/images/volunteers-action.jpg"
                  alt="Young college volunteers handing out food packets at a community drive"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 500px"
                />
              </div>
            </div>
          </div>

          {/* Right: Text and Features */}
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Show up, lend a hand, see the real impact.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                Volunteers make ground relief possible. Connect directly with verified
                NGOs that need hands right now, without complicated onboarding.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <IconSearch size={20} aria-hidden />
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  Find Local Drives
                </h3>
                <p className="text-sm text-muted-foreground">
                  Browse food distribution and relief events near your exact pincode.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <IconClipboardCheck size={20} aria-hidden />
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  One-Tap Signup
                </h3>
                <p className="text-sm text-muted-foreground">
                  Register for an activity and get clear instructions on timings
                  instantly.
                </p>
              </div>
            </div>

            <div className="pt-4">
              <a
                href="/volunteer-onboarding"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-foreground px-8 text-[16px] font-medium text-background transition-colors hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Join as a volunteer
                <IconArrowRight size={20} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
