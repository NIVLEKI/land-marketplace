import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";
import { SITE_NAME } from "@/lib/format";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: `${SITE_NAME} | Land for sale in Othaya, Nyeri`,
  description:
    "Land in Othaya, Chinga and Muirungi, visited and checked by our team before you go.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${display.variable} ${body.variable} min-h-screen bg-cream font-[family-name:var(--font-body)] text-ink antialiased`}
      >
        <header className="sticky top-0 z-40 bg-ink text-cream">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-xl font-bold text-cream"
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 28 28"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="28" height="28" rx="7" fill="#1B4D2E" />
                <ellipse cx="14" cy="15" rx="9" ry="5.5" fill="none" stroke="#F7F3E8" strokeWidth="1.5" />
                <ellipse cx="14" cy="15" rx="4.5" ry="2.6" fill="none" stroke="#F7F3E8" strokeWidth="1.5" />
              </svg>
              {SITE_NAME}
            </Link>

            <nav className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-medium text-cream">
              <Link href="/properties" className="py-1 hover:text-glow">
                Browse our available land
              </Link>
              <Link href="/#how-it-works" className="py-1 hover:text-glow">
                How we do it
              </Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="mt-20 bg-ink text-sand">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-cream">
                {SITE_NAME}
              </p>
              <p className="mt-1 max-w-sm text-sm text-[#cfc9b6]">
                Land in Othaya, Chinga and Muirungi, visited and checked by our
                team before you go.
              </p>
            </div>
            <nav className="flex flex-col gap-2 text-sm font-medium text-cream">
              <Link href="/properties" className="hover:text-glow">
                Browse our available land
              </Link>
              <Link href="/#how-it-works" className="hover:text-glow">
                How we do it
              </Link>
            </nav>
          </div>
          <div className="border-t border-white/10">
            <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-[#cfc9b6]">
              Note that this is a Demo build. All listings shown are fictional test data. Questions to 0717328354 - Kelvin_Dev
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}