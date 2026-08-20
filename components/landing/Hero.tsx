import Image from "next/image";
import { IconArrowRight } from "@tabler/icons-react";

export function Hero(): React.JSX.Element {
  return (
    <section
      aria-label="Hero"
      className="relative w-full bg-background pt-[55vh] sm:pt-[60vh] lg:pt-[70vh] pb-16 lg:pb-24"
    >
      {/* Full Bleed Background Image */}
      <div className="absolute top-0 left-0 w-full h-[65vh] sm:h-[70vh] lg:h-[85vh] z-0">
        <Image
          src="/images/hero-community.jpg"
          alt="Community volunteers packing food resources"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
        {/* Subtle dark gradient at the bottom edge to help the overlapping card pop */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
      </div>

      {/* Content Container (The Overlapping Card) */}
      <div className="relative z-10 mx-auto max-w-7xl px-6">
        
        {/* Solid white card overlapping the photograph, matching the classic NGO layout */}
        <div className="mx-auto w-full max-w-6xl bg-card border border-border shadow-xl rounded-md p-8 sm:p-10 lg:p-16">
          
          <span className="font-heading text-sm font-bold tracking-wider text-muted-foreground uppercase mb-4 block">
            Give Help. Get Help.
          </span>
          
          <h1 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground md:text-5xl lg:text-[64px] max-w-4xl">
            Connect food resources with the people who need them.
          </h1>
          
          <p className="mt-6 text-[18px] leading-relaxed text-muted-foreground max-w-3xl">
            ResourceBridge gives NGOs and volunteers one place to coordinate donations, manage beneficiaries, and keep every resource visible from donation to distribution.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
            <a
              href="/ngo-onboarding"
              className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-primary px-8 text-[16px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Get Started
              <IconArrowRight size={20} aria-hidden="true" />
            </a>
            <a
              href="#how-it-works"
              className="flex h-12 w-full sm:w-auto items-center justify-center rounded-md border border-border/50 bg-background px-8 text-[16px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Explore platform
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}