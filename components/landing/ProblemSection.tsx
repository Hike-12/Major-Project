export function ProblemSection(): React.JSX.Element {
  return (
    <section
      aria-label="The problem"
      className="w-full bg-background"
    >
      <div className="mx-auto max-w-3xl px-6 py-20 lg:py-28">
        {/* Centered editorial layout */}
        <div className="flex flex-col items-center gap-6 text-center lg:gap-8">
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Resources exist. Needs are real. The connection is broken.
          </h2>

          <div className="flex max-w-2xl flex-col gap-5 text-left text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p>
              Food donors — restaurants, grocers, event organizers — regularly
              have surplus that could feed people. At the same time, NGOs on the
              ground know exactly which families need help and where. But these
              two groups rarely operate with the same information, and the gap
              between them is filled by phone calls, spreadsheets, and luck.
            </p>

            <p>
              NGOs lack shared visibility into what is available across the
              network. A food bank in one neighbourhood may be turning donors
              away while a community kitchen three kilometres over is running
              short. Without a common view, duplication and waste are the
              default — not because anyone is careless, but because coordination
              at scale is genuinely hard.
            </p>

            <p>
              Volunteers want to help but spend too much time figuring out where
              they are needed and what to do when they arrive. Beneficiaries
              navigate overlapping programmes with no single place to see their
              own history or understand what assistance is available. Everyone
              involved is working hard. The system they are working inside just
              was not built for them to work together.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}