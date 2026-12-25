import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMember } from "@/lib/member";
import { formatKES } from "@/lib/format";
import type { QuoteLine } from "@/lib/fees";

export const dynamic = "force-dynamic";

const STEPS = [
  { key: "REQUESTED", label: "Request received" },
  { key: "QUOTED", label: "Quote sent" },
  { key: "PAID", label: "Payment received" },
  { key: "CONFIRMED", label: "Visit confirmed" },
  { key: "COMPLETED", label: "Completed" },
];

const QUOTE_LABEL: Record<string, string> = {
  SENT: "Waiting for your reply",
  ACCEPTED: "Accepted",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const PAYMENT_LABEL: Record<string, string> = {
  SUCCESS: "Paid",
  PENDING: "Waiting",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export default async function AccountVisitsPage() {
  const member = await getMember();
  if (!member) redirect("/login?next=/account/visits");

  const [bookings, payments] = await Promise.all([
    prisma.visitBooking.findMany({
      where: { userId: member.id },
      orderBy: { createdAt: "desc" },
      include: {
        property: { select: { title: true, slug: true, status: true, county: true } },
        // Only quotes that were actually sent to the member, never drafts
        quotes: {
          where: { sentAt: { not: null }, status: { not: "SUPERSEDED" } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),
    prisma.payment.findMany({
      where: { OR: [{ userId: member.id }, { booking: { userId: member.id } }] },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { property: { select: { title: true } } },
    }),
  ]);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-xl font-bold">My visits</h2>

        {bookings.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-line bg-sand p-6">
            <p className="text-muted">You have not booked a visit yet.</p>
            <Link
              href="/properties"
              className="mt-3 inline-block rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
            >
              Browse land
            </Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-4">
            {bookings.map((b) => {
              const stepIndex = STEPS.findIndex((s) => s.key === b.status);
              const cancelled = b.status === "CANCELLED";
              const quote = b.quotes[0];
              const lines = quote && Array.isArray(quote.lines) ? (quote.lines as unknown as QuoteLine[]) : [];
              // The member sees only the buyer side of the quote, never internal figures
              const buyerLines = lines.filter((l) => l.payer === "BUYER" && l.amount > 0);
              const buyerFees = buyerLines.reduce((sum, l) => sum + l.amount, 0);
              const plotPrice = quote ? quote.buyerTotal - buyerFees : 0;
              const publicPlot =
                b.property.status === "AVAILABLE" || b.property.status === "UNDER_OFFER";

              return (
                <li key={b.id} className="rounded-2xl border border-line bg-sand p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">
                        {publicPlot ? (
                          <Link href={`/properties/${b.property.slug}`} className="underline underline-offset-4">
                            {b.property.title}
                          </Link>
                        ) : (
                          b.property.title
                        )}
                      </p>
                      <p className="text-sm text-muted">
                        {b.property.county} County, visit on {b.visitDate.toLocaleDateString("en-GB")}
                      </p>
                    </div>
                    {cancelled && (
                      <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-cream">
                        Cancelled
                      </span>
                    )}
                  </div>

                  {cancelled ? (
                    <p className="mt-3 rounded-xl border border-line bg-cream p-3 text-sm text-ink">
                      {b.statusReason ?? "This request was cancelled."}
                    </p>
                  ) : (
                    <ol className="mt-4 grid gap-2 sm:grid-cols-5">
                      {STEPS.map((s, i) => (
                        <li
                          key={s.key}
                          className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                            i < stepIndex
                              ? "bg-mint text-forest"
                              : i === stepIndex
                              ? "bg-forest text-cream"
                              : "border border-line bg-cream text-muted"
                          }`}
                        >
                          {s.label}
                        </li>
                      ))}
                    </ol>
                  )}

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
                          <dt className="text-muted">Plot price</dt>
                          <dd className="text-ink">{formatKES(plotPrice)}</dd>
                        </div>
                        {buyerLines.map((l, i) => (
                          <div key={i} className="flex justify-between gap-4">
                            <dt className="text-muted">{l.label}</dt>
                            <dd className="text-ink">{formatKES(l.amount)}</dd>
                          </div>
                        ))}
                        <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
                          <dt className="text-ink">Total</dt>
                          <dd className="text-forest">{formatKES(quote.buyerTotal)}</dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">My payments</h2>

        {payments.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-sand p-6 text-muted">
            No payments yet. When you pay for a visit or a service, it will appear here with its
            receipt number.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-sand">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">For</th>
                  <th className="p-3 font-medium">Receipt</th>
                  <th className="p-3 text-right font-medium">Amount</th>
                  <th className="p-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="p-3 whitespace-nowrap">
                      {(p.paidAt ?? p.createdAt).toLocaleDateString("en-GB")}
                    </td>
                    <td className="p-3">
                      {p.purpose}
                      {(p.plotTitle ?? p.property?.title) && (
                        <span className="block text-xs text-muted">{p.plotTitle ?? p.property?.title}</span>
                      )}
                    </td>
                    <td className="p-3 whitespace-nowrap">{p.mpesaReceipt ?? "-"}</td>
                    <td className="p-3 text-right whitespace-nowrap">{formatKES(p.amount)}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          p.status === "SUCCESS" ? "bg-mint text-forest" : "bg-cream text-ink"
                        }`}
                      >
                        {PAYMENT_LABEL[p.status] ?? p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}