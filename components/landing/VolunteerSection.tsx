import Image from "next/image";
import { IconSearch, IconClipboardCheck, IconArrowRight } from "@tabler/icons-react";

export function VolunteerSection(): React.JSX.Element {
  return (
    <section
      id="volunteers"
      aria-label="For volunteers"
      className="w-full bg-transparent py-20 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 relative">
        <div className="flex flex-col lg:flex-row items-center lg:items-start lg:gap-0 mt-8 lg:mt-16">
          {/* Main Photograph breaking the grid */}
          <div className="w-full lg:w-[60%] relative z-[10000] lg:-ml-12">
            <div className="relative aspect-[4/3] lg:aspect-[16/10] w-full overflow-hidden rounded-3xl shadow-md border border-border/40 bg-background/50">
              <Image
                src="/images/volunteer-section-sketch.jpg"
                alt="Young college volunteers handing out food packets at a community drive"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            </div>
          </div>

          {/* Overlapping Text Box */}
          <div className="w-full lg:w-[45%] relative z-[10001] -mt-16 lg:mt-0 lg:-ml-16">
            <div className="bg-card p-8 sm:p-12 lg:p-14 rounded-4xl shadow-2xl shadow-black/5 border border-border/60 flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                  Show up, lend a hand, see the real impact.
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Volunteers make ground relief possible. Connect directly with verified
                  NGOs that need hands right now, without complicated onboarding.
                </p>
              </div>

              <div className="grid gap-8 sm:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <IconSearch size={24} aria-hidden />
                  </div>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    Find Local Drives
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Browse relief events near your exact pincode.
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <IconClipboardCheck size={24} aria-hidden />
                  </div>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    One-Tap Signup
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Register and get clear instructions instantly.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href="/volunteer-onboarding"
                  className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Join as a volunteer
                  <IconArrowRight size={20} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
