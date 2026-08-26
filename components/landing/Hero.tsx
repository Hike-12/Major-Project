import Image from "next/image";
import { IconArrowRight, IconPlayerPlayFilled } from "@tabler/icons-react";

export function Hero(): React.JSX.Element {
  return (
    <section
      aria-label="Hero"
      className="relative w-full bg-background pt-24 sm:pt-28 pb-12 sm:pb-16 lg:pb-20 overflow-hidden"
    >
      {/* Full Bleed 100vw Fullscreen Background Image */}
      <div className="absolute inset-0 top-0 left-0 w-full h-[600px] sm:h-[660px] lg:h-[720px] z-0">
        <Image
          src="/images/hero-sketch-clean.png"
          alt="Resource distribution network"
          fill
          priority
          className="object-cover object-center transform translate-x-[3vw] sm:translate-x-[5vw] lg:translate-x-[6.5vw] -translate-y-6 sm:-translate-y-8 lg:-translate-y-12"
          sizes="100vw"
        />
        {/* Subtle soft gradient wash on the left to guarantee crisp text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/95 via-50% to-transparent w-full sm:w-[80%] lg:w-[65%]" />
        {/* Soft fade at the very bottom edge */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      {/* Foreground Content Container */}
      <div className="relative z-10 mx-auto max-w-7xl px-6">
        {/* Top Left Headline Content */}
        <div className="pt-6 sm:pt-12 lg:pt-16 pb-44 sm:pb-56 lg:pb-64 max-w-md lg:max-w-lg">
          {/* Green accent dash */}
          <div className="h-1 w-8 bg-emerald-700 rounded-full mb-4" />

          {/* Subtitle */}
          <span className="font-heading text-xs sm:text-sm font-bold tracking-widest text-emerald-800 uppercase block mb-3">
            Give Help. Get Help.
          </span>

          {/* Main Headline */}
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.08] tracking-tight text-foreground">
            Connect food resources with the people who need them.
          </h1>
        </div>

        {/* Overlapping Bottom Floating Card */}
        <div className="mx-auto w-full max-w-6xl -mt-16 sm:-mt-20 lg:-mt-24 relative z-20">
          <div className="bg-card border border-border shadow-2xl shadow-black/5 rounded-3xl lg:rounded-4xl p-6 sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 max-w-2xl">
              <p className="text-base sm:text-lg leading-relaxed text-muted-foreground">
                ResourceBridge connects NGOs, volunteers and donors to make resource
                distribution transparent, traceable and effective — at every step.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <a
                  href="/ngo-onboarding"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm sm:text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Get started
                  <IconArrowRight size={18} aria-hidden="true" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border/80 bg-background px-6 text-sm sm:text-base font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <IconPlayerPlayFilled
                    size={13}
                    className="text-foreground"
                    aria-hidden="true"
                  />
                  See how it works
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
