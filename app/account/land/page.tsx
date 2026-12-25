import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMember } from "@/lib/member";
import { formatKES, formatSize } from "@/lib/format";
import type { QuoteLine } from "@/lib/fees";

export const dynamic = "force-dynamic";

const STAGE: Record<string, { label: string; style: string }> = {
  PENDING: { label: "Under review", style: "bg-cream text-ink" },
  AVAILABLE: { label: "Listed on the site", style: "bg-mint text-forest" },
  UNDER_OFFER: { label: "Under offer", style: "bg-forest text-cream" },
  SOLD: { label: "Sold", style: "bg-ink text-cream" },
};

const QUOTE_LABEL: Record<string, string> = {
  SENT: "Waiting for your reply",
  ACCEPTED: "Accepted",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default async function AccountLandPage() {
  const member = await getMember();
  if (!member) redirect("/login?next=/account/land");

  const [plots, quotes] = await Promise.all([
    prisma.property.findMany({
      where: { ownerId: member.id },
      orderBy: { createdAt: "desc" },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { bookings: true, inquiries: true } },
      },
    }),
    // Only quotes that were sent to this member, and only for plots they sent us
    prisma.quote.findMany({
      where: {
        userId: member.id,
        bookingId: null,
        sentAt: { not: null },
        status: { not: "SUPERSEDED" },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">My land</h2>
        <Link
          href="/sell"
          className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
        >
          Send us a plot
        </Link>
      </div>

      {plots.length === 0 ? (
        <div className="rounded-2xl border border-line bg-sand p-6">
          <p className="text-muted">
            You have not sent us any land yet. When you do, you can follow it here from review to sale.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {plots.map((p) => {
            const stage = STAGE[p.status] ?? STAGE.PENDING;
            const cover = p.images[0];
            const quote = quotes.find((q) => q.propertyId === p.id);
            const lines =
              quote && Array.isArray(quote.lines) ? (quote.lines as unknown as QuoteLine[]) : [];
            // The seller sees only their own side of the quote
            const sellerLines = lines.filter((l) => l.payer === "SELLER" && l.amount > 0);
            const publicPlot = p.status === "AVAILABLE" || p.status === "UNDER_OFFER";

            return (
              <li key={p.id} className="overflow-hidden rounded-2xl border border-line bg-sand">
                <div className="grid gap-0 sm:grid-cols-[200px_1fr]">
                  <div className="aspect-[4/3] bg-mint sm:aspect-auto">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover.url} alt={cover.caption ?? p.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center p-4 text-center text-sm text-muted">
                        Photos are added after our visit
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{p.title}</p>
                        <p className="text-sm text-muted">
                          {p.county} County, {formatSize(p.sizeAcres)}, sent on{" "}
                          {p.createdAt.toLocaleDateString("en-GB")}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.style}`}>
                        {stage.label}
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-ink">
                      Your asking price: <strong>{formatKES(p.ownerPrice)}</strong>
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {p._count.bookings} {p._count.bookings === 1 ? "visit request" : "visit requests"},{" "}
                      {p._count.inquiries} {p._count.inquiries === 1 ? "inquiry" : "inquiries"}
                    </p>

                    {quote && (
                      <div className="mt-4 rounded-xl border border-line bg-cream p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-ink">
                            Your quote, {quote.createdAt.toLocaleDateString("en-GB")}
                          </p>
                          <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-semibold text-ink">
                            {QUOTE_LABEL[quote.status] ?? quote.status}
                          </span>
                        </div>
                        <dl className="mt-3 space-y-1 text-sm">
                          <div className="flex justify-between gap-4">
                            <dt className="text-muted">Agreed price</dt>
                            <dd className="text-ink">{formatKES(quote.ownerPrice)}</dd>
                          </div>
                          {sellerLines.map((l, i) => (
                            <div key={i} className="flex justify-between gap-4">
                              <dt className="text-muted">{l.label}</dt>
                              <dd className="text-ink">- {formatKES(l.amount)}</dd>
                            </div>
                          ))}
                          <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
                            <dt className="text-ink">You receive</dt>
                            <dd className="text-forest">{formatKES(quote.sellerNet)}</dd>
                          </div>
                        </dl>
                      </div>
                    )}

                    {publicPlot && (
                      <Link
                        href={`/properties/${p.slug}`}
                        className="mt-4 inline-block text-sm font-semibold text-forest underline underline-offset-4"
                      >
                        View on the site
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}