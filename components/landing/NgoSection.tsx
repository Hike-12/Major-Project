import Image from "next/image";
import { IconClipboardList, IconUsersGroup, IconArrowRight } from "@tabler/icons-react";

export function NgoSection(): React.JSX.Element {
  return (
    <section
      id="ngos"
      aria-label="For NGOs"
      className="w-full bg-background border-t border-border/40"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          {/* Left: Text and Features */}
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Built for how ground teams actually operate.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                NGO work is intense and fast-paced. Our platform gives your team simple,
                rock-solid tools to coordinate volunteers, manage supplies, and share
                surplus.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <IconClipboardList size={20} aria-hidden />
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  Live Inventory
                </h3>
                <p className="text-sm text-muted-foreground">
                  Track incoming meals and storage capacity without manual spreadsheets.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <IconUsersGroup size={20} aria-hidden />
                </div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  Beneficiary History
                </h3>
                <p className="text-sm text-muted-foreground">
                  Get instant alerts if someone received similar relief recently.
                </p>
              </div>
            </div>

            <div className="pt-4">
              <a
                href="/ngo-onboarding"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-8 text-[16px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Register your NGO
                <IconArrowRight size={20} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right: Clean Photographic Composition */}
          <div className="relative flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[500px]">
              {/* Background accent layer */}
              <div className="absolute -inset-4 rounded-md bg-muted/40 sm:-inset-6 -z-10" />

              {/* Main Photograph */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md shadow-sm border border-border/40">
                <Image
                  src="/images/ngo-hub.jpg"
                  alt="NGO coordinators organizing food relief supplies"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 500px"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
