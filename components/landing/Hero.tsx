import Image from "next/image";
import { IconArrowRight, IconArrowDown } from "@tabler/icons-react";

export function Hero(): React.JSX.Element {
  return (
    <section
      aria-label="Hero"
      className="relative w-full overflow-hidden bg-background pb-16 pt-20 lg:pt-28"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center px-6 text-center">
        
        {/* Top Typography Section */}
        <h1 className="font-heading text-5xl font-extrabold leading-[1.1] tracking-tight text-foreground md:text-6xl lg:text-[64px] max-w-4xl">
          Ground-level NGO coordination, all in one place.
        </h1>

        <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-muted-foreground">
          A unified platform connecting grassroots NGOs, volunteers, local donors, and beneficiaries. Track relief resources, coordinate weekend drives, and make sure help reaches the right families without confusion.
        </p>

        {/* Call to Actions */}
        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
          <a
            href="/get-started"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-8 text-[16px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Get Started
            <IconArrowRight size={20} aria-hidden="true" />
          </a>
          <a
            href="#how-it-works"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-muted/40 px-8 text-[16px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            See how it works
            <IconArrowDown size={20} aria-hidden="true" />
          </a>
        </div>

        {/* Cinematic Full-Width Image Section */}
        <div className="mt-16 w-full max-w-6xl">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md shadow-sm sm:aspect-[21/9] bg-muted/20">
            <Image
              src="/images/hero-community.jpg"
              alt="Indian NGO team and volunteers coordinating community relief work in Mumbai"
              fill
              priority
              className="object-cover object-center"
              sizes="(max-width: 1280px) 100vw, 1152px"
            />
          </div>
        </div>

        {/* Clean, Centered Metrics Below Image */}
        <div className="mt-16 grid w-full max-w-4xl grid-cols-1 gap-8 border-t border-border/40 pt-10 sm:grid-cols-3">
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-heading text-3xl font-bold tracking-tight text-foreground">4 Roles</span>
            <span className="text-sm font-medium text-muted-foreground">NGOs, Volunteers, Donors, Beneficiaries</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-heading text-3xl font-bold tracking-tight text-foreground">100%</span>
            <span className="text-sm font-medium text-muted-foreground">Verified NGO Partners</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-heading text-3xl font-bold tracking-tight text-foreground">Live</span>
            <span className="text-sm font-medium text-muted-foreground">Resource &amp; Drive Tracking</span>
          </div>
        </div>

      </div>
    </section>
  );
}