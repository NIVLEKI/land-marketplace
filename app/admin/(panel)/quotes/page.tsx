import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatKES } from "@/lib/format";
import type { QuoteLine } from "@/lib/fees";
import { buildQuoteMessage, toWhatsAppNumber } from "@/lib/quote-message";
import { getSoldHours } from "@/lib/sale";
import {
  completeSaleAction,
  deleteQuoteAction,
  setQuotePurposeAction,
  setQuoteStatusAction,
} from "@/lib/sale-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import CopyButton from "@/components/admin/CopyButton";

export const dynamic = "force-dynamic";

const OPEN = ["DRAFT", "SENT", "ACCEPTED"];

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  ACCEPTED: "Accepted",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  SUPERSEDED: "Replaced",
};

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "border border-line bg-cream text-ink",
  SENT: "bg-[#F3E7C2] text-[#5C4A12]",
  ACCEPTED: "bg-mint text-forest",
  COMPLETED: "bg-forest text-cream",
  CANCELLED: "bg-ink text-cream",
  SUPERSEDED: "border border-line bg-cream text-muted",
};

const button = "rounded-lg px-4 py-2 text-sm font-semibold";
const primary = `${button} bg-forest text-cream hover:bg-deep`;
const outline = `${button} border border-forest text-forest hover:bg-mint`;
const danger = `${button} border border-[#8B1E1E] text-[#8B1E1E] hover:bg-[#F6E3E3]`;

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; open?: string; view?: string }>;
}) {
  const { ok, error, open, view: viewParam } = await searchParams;
  const view = viewParam === "closed" ? "closed" : viewParam === "all" ? "all" : "open";

  const quotes = await prisma.quote.findMany({
    where:
      view === "open"
        ? { status: { in: ["DRAFT", "SENT", "ACCEPTED"] } }
        : view === "closed"
        ? { status: { in: ["COMPLETED", "CANCELLED", "SUPERSEDED"] } }
        : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      booking: { select: { status: true } },
      payments: { select: { status: true, amount: true } },
    },
  });

  // What else is open on the same plots, so the sale confirmation can say what will happen
  const plotIds = [...new Set(quotes.map((q) => q.propertyId).filter((id): id is string => !!id))];
  const [hours, openBookings, openQuotes] = await Promise.all([
    getSoldHours(),
    prisma.visitBooking.findMany({
      where: {
        propertyId: { in: plotIds },
        status: { in: ["REQUESTED", "QUOTED", "PAID", "CONFIRMED"] },
      },
      select: { id: true, propertyId: true, buyerName: true, status: true },
    }),
    prisma.quote.findMany({
      where: { propertyId: { in: plotIds }, status: { in: ["DRAFT", "SENT", "ACCEPTED"] } },
      select: { id: true, propertyId: true },
    }),
  ]);

  const tabs = [
    { key: "open", label: "Open" },
    { key: "closed", label: "Finished" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">Quotes</h1>
        <Link href="/admin/quotes/new" className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep">
          New quote
        </Link>
      </div>

      {ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{ok}</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/quotes?view=${t.key}`}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              view === t.key ? "bg-forest text-cream" : "border border-line bg-sand text-ink hover:border-forest"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {quotes.length === 0 ? (
        <p className="rounded-2xl border border-line bg-sand p-8 text-center text-muted">
          {view === "open"
            ? "No open quotes. Open a request and choose Create quote."
            : "Nothing here yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {quotes.map((q) => {
            const lines = Array.isArray(q.lines) ? (q.lines as unknown as QuoteLine[]) : [];
            const isOpen = OPEN.includes(q.status);
            const totals = { buyerTotal: q.buyerTotal, sellerNet: q.sellerNet };
            const buyerFees = lines
              .filter((l) => l.payer === "BUYER")
              .reduce((sum, l) => sum + l.amount, 0);
            const listedPrice = q.buyerTotal - buyerFees;
            const paid = q.payments
              .filter((p) => p.status === "SUCCESS")
              .reduce((sum, p) => sum + p.amount, 0);
            const waitingDays =
              q.status === "SENT" && q.sentAt
                ? Math.floor((Date.now() - q.sentAt.getTime()) / 86_400_000)
                : 0;

            const audiences = isOpen
              ? (["BUYER", "SELLER"] as const).filter((a) =>
                  lines.some((l) => l.payer === a && l.amount > 0)
                )
              : [];

            // For the sale confirmation
            const plotBookings = openBookings.filter((b) => b.propertyId === q.propertyId);
            const otherBookings = plotBookings.filter((b) => b.id !== q.bookingId);
            const otherQuotes = openQuotes.filter((o) => o.propertyId === q.propertyId && o.id !== q.id);
            const saleMessage =
              `Complete the sale of "${q.plotTitle}"?\n\n` +
              `This will:\n` +
              `- mark the plot as sold, with a red SOLD mark for ${hours} hours, then remove it from the site\n` +
              `- complete this sale\n` +
              `- cancel ${otherBookings.length} other visit ${otherBookings.length === 1 ? "request" : "requests"} and close ${otherQuotes.length} other open ${otherQuotes.length === 1 ? "quote" : "quotes"}, and tell each member in their account\n` +
              `- lock the plot, so it can only be deleted\n\n` +
              `This cannot be undone.`;

            return (
              <li key={q.id}>
                <details open={open === q.id} className="rounded-2xl border border-line bg-sand p-4">
                  <summary className="cursor-pointer">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{q.plotTitle}</p>
                        <p className="text-sm text-muted">
                          {q.clientName ?? "No client name"}
                          {q.clientPhone ? `, ${q.clientPhone}` : ""}, {q.createdAt.toLocaleDateString("en-GB")}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`rounded-full px-2.5 py-1 font-semibold ${STATUS_STYLE[q.status] ?? ""}`}>
                          {STATUS_LABEL[q.status] ?? q.status}
                        </span>
                        <span className="rounded-full border border-line bg-cream px-2.5 py-1 font-semibold text-ink">
                          {q.purpose === "SALE" ? "Sale" : "Visit"}
                        </span>
                        {paid > 0 && (
                          <span className="rounded-full bg-forest px-2.5 py-1 font-semibold text-cream">
                            Paid {formatKES(paid)}
                          </span>
                        )}
                        {waitingDays >= 3 && (
                          <span className="rounded-full bg-[#F3E7C2] px-2.5 py-1 font-semibold text-[#5C4A12]">
                            No reply for {waitingDays} days
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-ink">
                      Buyer pays <strong>{formatKES(q.buyerTotal)}</strong>, seller receives{" "}
                      <strong>{formatKES(q.sellerNet)}</strong>, our revenue{" "}
                      <strong>{formatKES(q.ourRevenue)}</strong>
                    </p>
                  </summary>

                  <div className="mt-4 space-y-5 border-t border-line pt-4">
                    {/* Locked and finished quotes say why, and offer only what is allowed */}
                    {q.status === "COMPLETED" && (
                      <p className="rounded-xl border border-forest bg-mint p-3 text-sm text-ink">
                        Completed{q.statusChangedAt ? ` on ${q.statusChangedAt.toLocaleDateString("en-GB")}` : ""}.
                        This quote is locked and kept as the record of the deal.
                      </p>
                    )}
                    {q.status === "CANCELLED" && (
                      <p className="rounded-xl border border-ink bg-cream p-3 text-sm text-ink">
                        Cancelled{q.statusChangedAt ? ` on ${q.statusChangedAt.toLocaleDateString("en-GB")}` : ""}
                        {q.statusReason ? `: ${q.statusReason}` : ""}. This quote is locked. It can only be deleted.
                      </p>
                    )}
                    {q.status === "SUPERSEDED" && (
                      <p className="rounded-xl border border-line bg-cream p-3 text-sm text-muted">
                        Replaced by a newer quote. It is locked and can only be deleted.
                      </p>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-muted">
                            <th className="pb-2 font-medium">Line</th>
                            <th className="pb-2 font-medium">Who pays</th>
                            <th className="pb-2 text-right font-medium">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-line">
                            <td className="py-2">Owner price</td>
                            <td className="py-2 text-muted">Plot</td>
                            <td className="py-2 text-right">{formatKES(q.ownerPrice)}</td>
                          </tr>
                          {listedPrice !== q.ownerPrice && (
                            <tr className="border-t border-line">
                              <td className="py-2">Listed price on the site</td>
                              <td className="py-2 text-muted">Buyer sees</td>
                              <td className="py-2 text-right">{formatKES(listedPrice)}</td>
                            </tr>
                          )}
                          {lines.map((l, i) => (
                            <tr key={i} className="border-t border-line">
                              <td className="py-2">
                                {l.label}
                                {!l.revenue && <span className="ml-2 text-xs text-muted">pass-through</span>}
                              </td>
                              <td className="py-2 text-muted">{l.payer === "BUYER" ? "Buyer" : "Seller"}</td>
                              <td className="py-2 text-right">{formatKES(l.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <p className="text-sm text-muted">
                      Commission was{" "}
                      {q.commissionMode === "ADD_TO_PRICE"
                        ? "charged to the buyer on top of the price"
                        : "taken from the seller's proceeds"}
                      .
                    </p>
                    {q.notes && (
                      <p className="whitespace-pre-line rounded-xl border border-line bg-cream p-3 text-sm text-ink">
                        {q.notes}
                      </p>
                    )}

                    {isOpen && (
                      <form action={setQuotePurposeAction} className="flex flex-wrap items-center gap-2 text-sm">
                        <input type="hidden" name="id" value={q.id} />
                        <label className="font-semibold text-ink" htmlFor={`purpose-${q.id}`}>
                          This quote is for
                        </label>
                        <select
                          id={`purpose-${q.id}`}
                          name="purpose"
                          defaultValue={q.purpose}
                          className="rounded-lg border border-line bg-cream px-3 py-2 text-ink"
                        >
                          <option value="VISIT">A visit or handling fee</option>
                          <option value="SALE">The sale of the plot</option>
                        </select>
                        <button type="submit" className={outline}>
                          Save type
                        </button>
                      </form>
                    )}

                    {audiences.map((a) => {
                      const message = buildQuoteMessage({
                        audience: a,
                        clientName: q.clientName ?? "",
                        plotTitle: q.plotTitle,
                        ownerPrice: q.ownerPrice,
                        listedPrice,
                        lines,
                        totals,
                      });
                      const number = q.clientPhone ? toWhatsAppNumber(q.clientPhone) : null;
                      return (
                        <div key={a} className="rounded-xl border border-line bg-cream p-3">
                          <p className="text-sm font-semibold text-ink">
                            Message for the {a === "BUYER" ? "buyer" : "seller"}
                          </p>
                          <textarea
                            readOnly
                            value={message}
                            rows={8}
                            className="mt-2 w-full rounded-lg border border-line bg-sand p-3 text-sm text-ink"
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-3">
                            <CopyButton text={message} />
                            {number && (
                              <a
                                href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg bg-forest px-3 py-1.5 text-sm font-semibold text-cream hover:bg-deep"
                              >
                                Open in WhatsApp
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Actions: only what the current status allows */}
                    <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
                      {q.status === "DRAFT" && (
                        <form action={setQuoteStatusAction}>
                          <input type="hidden" name="id" value={q.id} />
                          <input type="hidden" name="to" value="SENT" />
                          <button type="submit" className={primary}>
                            Mark as sent
                          </button>
                        </form>
                      )}

                      {q.status === "SENT" && (
                        <form action={setQuoteStatusAction}>
                          <input type="hidden" name="id" value={q.id} />
                          <input type="hidden" name="to" value="ACCEPTED" />
                          <button type="submit" className={primary}>
                            Mark as accepted
                          </button>
                        </form>
                      )}

                      {(q.status === "SENT" || q.status === "ACCEPTED") && q.purpose === "VISIT" && (
                        <form action={setQuoteStatusAction}>
                          <input type="hidden" name="id" value={q.id} />
                          <input type="hidden" name="to" value="COMPLETED" />
                          <ConfirmButton
                            message="Mark this visit quote as completed? It becomes locked."
                            className={outline}
                          >
                            Mark as completed
                          </ConfirmButton>
                        </form>
                      )}

                      {(q.status === "SENT" || q.status === "ACCEPTED") && q.purpose === "SALE" && q.propertyId && (
                        <form action={completeSaleAction} className="flex flex-wrap items-end gap-2">
                          <input type="hidden" name="quoteId" value={q.id} />
                          {!q.bookingId && (
                            <label className="text-sm font-semibold text-ink">
                              Who bought it?
                              <select
                                name="winnerBookingId"
                                defaultValue=""
                                className="mt-1 block rounded-lg border border-line bg-cream px-3 py-2 text-ink"
                              >
                                <option value="">Sold outside the site</option>
                                {plotBookings.map((b) => (
                                  <option key={b.id} value={b.id}>
                                    {b.buyerName} (visit request, {b.status.toLowerCase()})
                                  </option>
                                ))}
                              </select>
                            </label>
                          )}
                          <ConfirmButton message={saleMessage} className={primary}>
                            Complete sale
                          </ConfirmButton>
                        </form>
                      )}

                      {isOpen && (
                        <form action={setQuoteStatusAction}>
                          <input type="hidden" name="id" value={q.id} />
                          <input type="hidden" name="to" value="CANCELLED" />
                          <ConfirmButton
                            message={
                              "Cancel this quote?\n\nIt becomes locked and can only be deleted afterwards. " +
                              (q.sentAt ? "The client will be told it was withdrawn." : "It was never sent, so no one is told.")
                            }
                            className={danger}
                          >
                            Cancel quote
                          </ConfirmButton>
                        </form>
                      )}

                      {(q.status === "DRAFT" || q.status === "CANCELLED" || q.status === "SUPERSEDED") && (
                        <form action={deleteQuoteAction}>
                          <input type="hidden" name="id" value={q.id} />
                          <ConfirmButton message="Delete this quote? This cannot be undone." className={danger}>
                            Delete
                          </ConfirmButton>
                        </form>
                      )}
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}