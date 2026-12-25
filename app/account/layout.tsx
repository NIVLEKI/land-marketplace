import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMember } from "@/lib/member";
import AccountNav from "@/components/AccountNav";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getMember();
  if (!member) redirect("/login?next=/account");

  const unread = await prisma.notification.count({
    where: { userId: member.id, readAt: null },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">My account</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <AccountNav unread={unread} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}