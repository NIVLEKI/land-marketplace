import type { Metadata } from "next";
import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";
import { SITE_NAME } from "@/lib/format";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { getMember } from "@/lib/member";
import { prisma } from "@/lib/prisma";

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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getMember();
  const unread = member
  ? await prisma.notification.count({ where: { userId: member.id, readAt: null } })
  : 0;
  return (
    <html lang="en">
      <body
        className={`${display.variable} ${body.variable} flex min-h-screen flex-col bg-cream font-[family-name:var(--font-body)] text-ink antialiased`}
      >
        <SiteHeader member={member ? { name: member.name, unread } : null} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}