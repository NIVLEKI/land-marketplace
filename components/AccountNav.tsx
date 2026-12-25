"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/visits", label: "Visits and payments", exact: false },
  { href: "/account/land", label: "My land", exact: false },
  { href: "/account/profile", label: "Profile", exact: false },
];

export default function AccountNav({ unread }: { unread: number }) {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Account"
      className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0"
    >
      <ul className="flex gap-2 lg:flex-col">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold ${
                  active
                    ? "bg-forest text-cream"
                    : "border border-line bg-sand text-ink hover:border-forest"
                }`}
              >
                {item.label}
                {item.href === "/account" && unread > 0 && (
                  <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-cream">
                    {unread}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}