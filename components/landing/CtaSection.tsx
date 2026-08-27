import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";

export function CtaSection(): React.JSX.Element {
  return (
    <section
      aria-label="Call to action"
      className="w-full bg-background border-t border-border/40"
    >
      <div className="mx-auto max-w-5xl px-6 py-24 lg:py-32">
        <div className="flex flex-col items-center gap-8 text-center">
          <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl max-w-3xl">
            Let&apos;s make relief work faster and more connected.
          </h2>

          <p className="max-w-2xl text-[18px] leading-relaxed text-muted-foreground">
            Whether you run a local NGO, want to volunteer your weekends, or have extra
            food to donate, the platform is ready for you.
          </p>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-8 text-[16px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Get Started
              <IconArrowRight size={20} aria-hidden="true" />
            </Link>
            <Link
              href="/ngo-onboarding"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-card border border-border/50 px-8 text-[16px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Register your NGO
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
