import { IconArrowRight } from "@tabler/icons-react";

export function CtaSection(): React.JSX.Element {
  return (
    <section
      aria-label="Call to action"
      className="w-full bg-primary"
    >
      <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
        <div className="flex flex-col items-center gap-6 text-center">
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-primary-foreground sm:text-4xl lg:text-5xl">
            Ready to make every resource count?
          </h2>
          <p className="max-w-lg text-base leading-relaxed text-primary-foreground/80 sm:text-lg">
            Join the NGOs and volunteers already using ResourceBridge to
            coordinate relief, track donations, and reach the people who need
            help most.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center pt-2">
            <a
              href="/get-started"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary-foreground px-6 text-base font-medium text-primary transition-colors hover:bg-primary-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Get started
              <IconArrowRight size={18} aria-hidden="true" />
            </a>
            <a
              href="/ngo-onboarding"
              className="inline-flex items-center gap-1.5 text-base font-medium text-primary-foreground underline underline-offset-4 transition-colors hover:text-primary-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Register your NGO
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}