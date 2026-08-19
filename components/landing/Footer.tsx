import { IconArrowUpRight } from "@tabler/icons-react";

interface FooterLink {
  label: string;
  href: string;
}

const platformLinks: FooterLink[] = [
  { label: "How It Works", href: "#how-it-works" },
  { label: "For NGOs", href: "#ngos" },
  { label: "For Volunteers", href: "#volunteers" },
  { label: "Platform", href: "#platform" },
  { label: "About", href: "#about" },
];

const actionLinks: FooterLink[] = [
  { label: "Get Started", href: "/get-started" },
  { label: "Register NGO", href: "/ngo-onboarding" },
  { label: "Join as Volunteer", href: "/volunteer-onboarding" },
  { label: "Log In", href: "/login" },
];

export function Footer(): React.JSX.Element {
  return (
    <footer
      className="w-full border-t border-border bg-muted"
      role="contentinfo"
    >
      <div className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
            <a
              href="#"
              className="font-heading text-xl font-bold tracking-tight text-foreground hover:text-primary transition-colors"
            >
              ResourceBridge
            </a>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              A centralized platform connecting NGOs, volunteers, donors, and
              beneficiaries — so resources reach the right people at the right
              time.
            </p>
          </div>

          {/* Platform links */}
          <div className="flex flex-col gap-3">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Platform
            </h3>
            <ul className="flex flex-col gap-2.5">
              {platformLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Action links */}
          <div className="flex flex-col gap-3">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Get Involved
            </h3>
            <ul className="flex flex-col gap-2.5">
              {actionLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact / external */}
          <div className="flex flex-col gap-3">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Contact
            </h3>
            <ul className="flex flex-col gap-2.5">
              <li>
                <a
                  href="mailto:hello@resourcebridge.org"
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  hello@resourcebridge.org
                  <IconArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/resourcebridge"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  GitHub
                  <IconArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} ResourceBridge. All rights
            reserved.
          </p>
          <div className="flex items-center gap-6">
            <a
              href="/privacy"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Privacy
            </a>
            <a
              href="/terms"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Terms
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}