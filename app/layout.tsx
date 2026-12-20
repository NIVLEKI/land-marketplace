import type { Metadata } from "next";
import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";
import { SITE_NAME } from "@/lib/format";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: `${SITE_NAME} | Land for sale across Kenya`,
  description:
    "Buy and sell land across Kenya. Every plot is visited and checked by our team, with no chain of brokers.",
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
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}