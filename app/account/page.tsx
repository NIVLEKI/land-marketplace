import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMember } from "@/lib/member";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  const member = await getMember();
  if (!member) redirect("/login?next=/account");

  async function markAllRead() {
    "use server";
    const current = await getMember();
    if (!current) redirect("/login?next=/account");
    await prisma.notification.updateMany({
      where: { userId: current.id, readAt: null },
      data: { readAt: new Date() },
    });
    redirect("/account");
  }

  const [notifications, activeVisits, quotesWaiting, plotCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: member.id },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.visitBooking.count({
      where: {
        userId: member.id,
        status: { in: ["REQUESTED", "QUOTED", "PAID", "CONFIRMED"] },
      },
    }),
    prisma.quote.count({ where: { userId: member.id, status: "SENT" } }),
    prisma.property.count({ where: { ownerId: member.id } }),
  ]);

  const firstName = member.name.split(" ")[0];
  const unread = notifications.filter((n) => !n.readAt).length;

  const cards = [
    { label: "Visits in progress", value: activeVisits, href: "/account/visits" },
    { label: "Quotes waiting for your reply", value: quotesWaiting, href: "/account/visits" },
    { label: "Plots you have sent us", value: plotCount, href: "/account/land" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Hello, {firstName}
        </h2>
        <p className="mt-1 text-muted">Here is where everything stands.</p>
      </div>

      {!member.onboarded && (
        <p className="rounded-2xl border border-forest bg-mint p-4 text-sm text-ink">
          Tell us whether you are buying, selling or both, so we can show you the right things.{" "}
          <Link href="/account/profile" className="font-semibold text-forest underline underline-offset-4">
            Choose now
          </Link>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-2xl border border-line bg-sand p-5 hover:border-forest"
          >
            <p className="text-3xl font-bold text-forest">{c.value}</p>
            <p className="mt-1 text-sm text-muted">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        {(member.wantsToBuy || !member.onboarded) && (
          <Link
            href="/properties"
            className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
          >
            Browse land
          </Link>
        )}
        {(member.wantsToSell || !member.onboarded) && (
          <Link
            href="/sell"
            className="rounded-xl border border-forest px-5 py-2.5 font-semibold text-forest hover:bg-mint"
          >
            Send us your land
          </Link>
        )}
      </div>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">
            Notifications{unread > 0 ? ` (${unread} new)` : ""}
          </h2>
          {unread > 0 && (
            <form action={markAllRead}>
              <button
                type="submit"
                className="text-sm font-semibold text-forest underline underline-offset-4"
              >
                Mark all as read
              </button>
            </form>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-sand p-6 text-muted">
            Nothing yet. Updates about your visits, quotes and plots will appear here.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {notifications.map((n) => {
              const content = (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-ink">{n.title}</p>
                    <p className="text-xs text-muted">{n.createdAt.toLocaleDateString("en-GB")}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">{n.body}</p>
                </>
              );
              const style = `block rounded-2xl border p-4 ${
                n.readAt ? "border-line bg-sand" : "border-forest bg-mint"
              }`;
              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link href={n.href} className={style}>
                      {content}
                    </Link>
                  ) : (
                    <div className={style}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}