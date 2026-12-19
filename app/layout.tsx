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
        className={`${display.variable} ${body.variable} min-h-screen bg-[#F7F3E8] font-[family-name:var(--font-body)] text-[#111111] antialiased`}
      >
        <header className="bg-[#111111]">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <Link
              href="/"
              className="font-[family-name:var(--font-display)] text-xl font-bold text-[#F7F3E8]"
            >
              {SITE_NAME}
            </Link>
            <nav className="flex gap-6 text-sm font-medium text-[#F7F3E8]">
              <Link href="/properties" className="hover:text-[#8FD19E]">
                Browse our available land
              </Link>
              <Link href="/#how-it-works" className="hover:text-[#8FD19E]">
                How we do it.
              </Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="mt-16 bg-[#111111] py-8 text-sm text-[#CFC9B6]">
          <div className="mx-auto max-w-6xl px-4">
            Mr Peter Macharia, this is a Demo build. All listings shown are fictional test data. Also allow me more time to enable a smooth development phase without destructions.
          </div>
        </footer>
      </body>
    </html>
  );
}
