"use client";

import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { IconMenu2, IconX } from "@tabler/icons-react";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#platform", label: "Platform" },
  { href: "#ngos", label: "NGOs" },
  { href: "#volunteers", label: "Volunteers" },
  { href: "#about", label: "AI Agents" },
] as const;

export function Navbar(): React.JSX.Element {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 0);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header
      className={`fixed top-0 z-[10005] w-full transition-all duration-200 ${
        scrolled
          ? "bg-background/90 backdrop-blur-md border-b border-border shadow-sm"
          : "bg-background border-b border-transparent"
      }`}
    >
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6"
        aria-label="Main navigation"
      >
        {/* Distinctive Logo Treatment */}
        <Link
          href="/"
          className="group flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded bg-foreground text-background transition-transform group-hover:scale-105">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12v-3a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v3" />
              <path d="M4 12v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-3" />
              <path d="M12 7v10" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
            </svg>
          </div>
          <span className="font-heading text-[18px] font-extrabold tracking-tight text-foreground">
            ResourceBridge
          </span>
        </Link>

        {/* Desktop nav links */}
        <ul className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-[16px] font-medium text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop CTA buttons */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            href="/login"
            className="text-[16px] font-medium text-foreground hover:text-primary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Log in
          </Link>
          <Link
            href="/ngo-onboarding"
            className="inline-flex h-10 items-center justify-center rounded-md bg-foreground px-5 text-[16px] font-medium text-background transition-colors hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Get started
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-md p-2 text-foreground hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <IconX className="h-6 w-6" aria-hidden="true" />
          ) : (
            <IconMenu2 className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* Mobile dropdown */}
      <div
        id="mobile-menu"
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          mobileOpen
            ? "max-h-[500px] opacity-100 border-b border-border"
            : "max-h-0 opacity-0"
        }`}
      >
        <div className="bg-background px-6 py-4 shadow-xl">
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="block rounded-md px-2 py-3 text-base font-medium text-foreground hover:bg-muted transition-colors"
                onClick={closeMobile}
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-md border border-border bg-transparent px-4 py-3 text-base font-medium text-foreground hover:bg-muted transition-colors"
              onClick={closeMobile}
            >
              Log in
            </Link>
            <Link
              href="/ngo-onboarding"
              className="inline-flex items-center justify-center rounded-md bg-foreground px-4 py-3 text-base font-medium text-background hover:opacity-90 transition-opacity"
              onClick={closeMobile}
            >
              Get started
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
