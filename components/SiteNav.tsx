"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const links = [
  { href: "/properties", label: "Browse land" },
  { href: "/#how-it-works", label: "How we do it" },
  { href: "/contact", label: "Contact" },
];

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the menu after the visitor goes to another page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close the menu with the Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Desktop and tablet: links sit in the header */}
      <nav
        aria-label="Main"
        className="hidden items-center gap-x-6 text-sm font-medium text-cream md:flex"
      >
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="py-1 hover:text-glow">
            {l.label}
          </Link>
        ))}
        <Link
          href="/sell"
          className="rounded-lg bg-forest px-3.5 py-1.5 font-semibold text-cream hover:bg-leaf"
        >
          Sell your land
        </Link>
      </nav>

      {/* Phones: one slim row with a menu button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-cream md:hidden"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {open ? (
            <path d="M5 5l10 10M15 5L5 15" />
          ) : (
            <path d="M3 6h14M3 10h14M3 14h14" />
          )}
        </svg>
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full border-t border-white/10 bg-ink px-4 pb-5 pt-1 shadow-xl shadow-ink/30 md:hidden"
        >
          <ul>
            {links.map((l) => (
              <li key={l.href} className="border-b border-white/10">
                <Link
                  href={l.href}
                  className="block py-3.5 text-base font-medium text-cream"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/sell"
            className="mt-4 block rounded-xl bg-forest px-4 py-3 text-center font-semibold text-cream"
          >
            Sell your land
          </Link>
        </nav>
      )}
    </>
  );
}