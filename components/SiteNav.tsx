"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const links = [
  { href: "/properties", label: "Browse land" },
  { href: "/#how-it-works", label: "How we do it" },
  { href: "/contact", label: "Contact" },
];

type MemberInfo = { name: string; unread: number } | null;

export default function SiteNav({ member }: { member: MemberInfo }) {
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

  async function logout() {
    try {
      await fetch("/api/member/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } finally {
      window.location.assign("/");
    }
  }

  const unreadBadge =
    member && member.unread > 0 ? (
      <span className="ml-1.5 rounded-full bg-forest px-2 py-0.5 text-xs font-semibold text-cream">
        {member.unread}
      </span>
    ) : null;

  return (
    <>
      {/* Large screens: links sit in the header */}
      <nav
        aria-label="Main"
        className="hidden items-center gap-x-5 text-sm font-medium text-cream lg:flex"
      >
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="py-1 hover:text-glow">
            {l.label}
          </Link>
        ))}

        {member ? (
          <>
            <Link href="/account" className="flex items-center py-1 hover:text-glow">
              My account
              {unreadBadge}
            </Link>
            <button type="button" onClick={logout} className="py-1 hover:text-glow">
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="py-1 hover:text-glow">
              Sign in
            </Link>
            <Link href="/register" className="py-1 hover:text-glow">
              Register
            </Link>
          </>
        )}

        <Link
          href="/sell"
          className="rounded-lg bg-forest px-3.5 py-1.5 font-semibold text-cream hover:bg-leaf"
        >
          Sell your land
        </Link>
      </nav>

      {/* Phones and tablets: one slim row with a menu button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-cream lg:hidden"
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
          {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
        </svg>
        {!open && member && member.unread > 0 && (
          <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-glow" aria-hidden="true" />
        )}
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full border-t border-white/10 bg-ink px-4 pb-5 pt-1 shadow-xl shadow-ink/30 lg:hidden"
        >
          <ul>
            {links.map((l) => (
              <li key={l.href} className="border-b border-white/10">
                <Link href={l.href} className="block py-3.5 text-base font-medium text-cream">
                  {l.label}
                </Link>
              </li>
            ))}

            {member ? (
              <>
                <li className="border-b border-white/10">
                  <Link
                    href="/account"
                    className="flex items-center py-3.5 text-base font-medium text-cream"
                  >
                    My account
                    {unreadBadge}
                  </Link>
                </li>
                <li className="border-b border-white/10">
                  <button
                    type="button"
                    onClick={logout}
                    className="block w-full py-3.5 text-left text-base font-medium text-cream"
                  >
                    Log out
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="border-b border-white/10">
                  <Link href="/login" className="block py-3.5 text-base font-medium text-cream">
                    Sign in
                  </Link>
                </li>
                <li className="border-b border-white/10">
                  <Link href="/register" className="block py-3.5 text-base font-medium text-cream">
                    Register
                  </Link>
                </li>
              </>
            )}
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