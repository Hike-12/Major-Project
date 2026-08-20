export function ProblemSection(): React.JSX.Element {
  return (
    <section
      aria-label="The problem"
      className="w-full bg-card border-t border-border/40"
    >
      <div className="mx-auto max-w-3xl px-6 py-20 lg:py-24">
        {/* Centered editorial layout */}
        <div className="flex flex-col items-center gap-6 text-center lg:gap-8">
          <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Food and resources exist. Needs are real. The connection is broken.
          </h2>

          <div className="flex max-w-2xl flex-col gap-5 text-left text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p>
              Every single day across our cities, restaurants, banquet halls, and local
              donors have perfectly good surplus food ready to give. At the same time,
              grassroots NGOs are running from pillar to post trying to arrange daily
              meals for families in nearby settlements.
            </p>

            <p>
              The issue is not a shortage of resources or intent. It is that everyone
              operates in silos using frantic phone calls, scattered WhatsApp groups, and
              outdated spreadsheets. One NGO centre might turn away food donors because
              their small fridge is full, while another community kitchen just two
              kilometres down the road is struggling to feed children that evening.
            </p>

            <p>
              Volunteers want to step up on weekends but spend hours figuring out which
              drive actually needs help today. Beneficiaries get caught in confusing
              queues without any recorded history. We built ResourceBridge to bring all
              these moving pieces into one clear, transparent system.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
