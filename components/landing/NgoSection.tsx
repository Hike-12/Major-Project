import Image from "next/image";
import { IconClipboardList, IconUsersGroup, IconArrowRight } from "@tabler/icons-react";

export function NgoSection(): React.JSX.Element {
  return (
    <section
      id="ngos"
      aria-label="For NGOs"
      className="w-full bg-transparent py-20 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 relative">
        <div className="flex flex-col lg:flex-row items-center">
          {/* Overlapping Text Box (Left) */}
          <div className="w-full lg:w-[45%] relative z-[10001] lg:-mr-16 order-last lg:order-first mt-8 lg:mt-0 -mt-16 sm:-mt-24">
            <div className="bg-card p-8 sm:p-12 lg:p-14 rounded-4xl shadow-2xl shadow-black/5 border border-border/60 flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                  Built for how ground teams actually operate.
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                  NGO work is intense and fast-paced. Our platform gives your team simple,
                  rock-solid tools to coordinate volunteers, manage supplies, and share
                  surplus.
                </p>
              </div>

              <div className="grid gap-8 sm:grid-cols-2">
                <div className="flex flex-col gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <IconClipboardList size={24} aria-hidden />
                  </div>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    Live Inventory
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Track incoming meals and storage capacity without manual spreadsheets.
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <IconUsersGroup size={24} aria-hidden />
                  </div>
                  <h3 className="font-heading text-base font-bold text-foreground">
                    Beneficiary History
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Get instant alerts if someone received similar relief recently.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href="/ngo-onboarding"
                  className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-8 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Register your NGO
                  <IconArrowRight size={20} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Main Photograph breaking the grid (Right) */}
          <div className="w-full lg:w-[60%] relative z-[10000] lg:-mr-12 order-first lg:order-last">
            <div className="relative aspect-[4/3] lg:aspect-[16/10] w-full overflow-hidden rounded-3xl shadow-md border border-border/40 bg-background/50">
              <Image
                src="/images/ngo-section-sketch.jpg"
                alt="NGO coordinators organizing food relief supplies"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
