"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_NAME } from "@/lib/format";
import SiteNav from "@/components/SiteNav";
// The public header and footer. They hide themselves on every /admin page,
// so the admin area only shows admin tools.

export function SiteHeader({
  member,
}: {
  member: { name: string; unread: number } | null;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <header className="sticky top-0 z-40 bg-ink text-cream">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-xl font-bold text-cream"
        >
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
            <rect width="28" height="28" rx="7" fill="#1B4D2E" />
            <ellipse cx="14" cy="15" rx="9" ry="5.5" fill="none" stroke="#F7F3E8" strokeWidth="1.5" />
            <ellipse cx="14" cy="15" rx="4.5" ry="2.6" fill="none" stroke="#F7F3E8" strokeWidth="1.5" />
          </svg>
          {SITE_NAME}
        </Link>

       
      </div>
    </header>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="mt-20 bg-ink text-sand">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold text-cream">
            {SITE_NAME}
          </p>
          <p className="mt-1 max-w-sm text-sm text-[#cfc9b6]">
            Land across Kenya, visited and checked by our team before you buy.
          </p>
        </div>
        <nav className="flex flex-col gap-2 text-sm font-medium text-cream">
          <Link href="/properties" className="hover:text-glow">
            Browse land
          </Link>
          <Link href="/sell" className="hover:text-glow">
            Sell your land
          </Link>
          <Link href="/#how-it-works" className="hover:text-glow">
            How we do it
          </Link>
          <Link href="/contact" className="hover:text-glow">
            Contact
          </Link>
          <Link href="/login" className="hover:text-glow">
            Sign in
          </Link>
          <Link href="/register" className="hover:text-glow">
            Register
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-[#cfc9b6]">
          &copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}