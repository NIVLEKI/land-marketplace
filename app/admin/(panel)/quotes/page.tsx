import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { formatKES } from "@/lib/format";
import type { QuoteLine } from "@/lib/fees";
import { buildQuoteMessage, toWhatsAppNumber } from "@/lib/quote-message";
import ConfirmButton from "@/components/admin/ConfirmButton";
import CopyButton from "@/components/admin/CopyButton";
import StatusBadge from "@/components/admin/StatusBadge";

export const dynamic = "force-dynamic";

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; open?: string }>;
}) {
  const { ok, error, open } = await searchParams;

async function markSent(form: FormData) {
  "use server";
  if (!(await isAdmin())) redirect("/admin/login");
  const id = String(form.get("id") ?? "");
  const quote = await prisma.quote.update({
    where: { id },
    data: { sentAt: new Date(), status: "SENT", statusChangedAt: new Date() },
  });
  if (quote.userId) {
    await prisma.notification.create({
      data: {
        userId: quote.userId,
        kind: "QUOTE_SENT",
        title: "You have a new quote",
        body: `We have sent you a quote for ${quote.plotTitle}.`,
        href: quote.bookingId ? "/account/visits" : "/account/land",
      },
    });
  }
  redirect(`/admin/quotes?ok=${encodeURIComponent("Marked as sent")}&open=${id}`);
}

  async function deleteQuote(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const id = String(form.get("id") ?? "");
    await prisma.quote.delete({ where: { id } });
    redirect(`/admin/quotes?ok=${encodeURIComponent("Quote deleted")}`);
  }

  const quotes = await prisma.quote.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      booking: { select: { status: true } },
      payments: { select: { status: true, amount: true } },
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">Quotes</h1>
        <Link
          href="/admin/quotes/new"
          className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
        >
          New quote
        </Link>
      </div>

      {ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{ok}</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      {quotes.length === 0 ? (
        <p className="rounded-2xl border border-line bg-sand p-8 text-center text-muted">
          No quotes yet. Open a request and choose Create quote.
        </p>
      ) : (
        <ul className="space-y-3">
          {quotes.map((q) => {
            const lines = Array.isArray(q.lines) ? (q.lines as unknown as QuoteLine[]) : [];
            const totals = { buyerTotal: q.buyerTotal, sellerNet: q.sellerNet };
            // The price the buyer saw is what is left of the buyer total after the buyer fees
            const buyerFees = lines
              .filter((l) => l.payer === "BUYER")
              .reduce((sum, l) => sum + l.amount, 0);
            const listedPrice = q.buyerTotal - buyerFees;
            const audiences = (["BUYER", "SELLER"] as const).filter((a) =>
              lines.some((l) => l.payer === a && l.amount > 0)
            );
            const paid = q.payments
              .filter((p) => p.status === "SUCCESS")
              .reduce((sum, p) => sum + p.amount, 0);

            return (
              <li key={q.id}>
                <details
                  open={open === q.id}
                  className="rounded-2xl border border-line bg-sand p-4"
                >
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
                        {q.booking && <StatusBadge status={q.booking.status} />}
                        <span
                          className={`rounded-full px-2.5 py-1 font-semibold ${
                            q.sentAt ? "bg-mint text-forest" : "bg-cream text-muted"
                          }`}
                        >
                          {q.sentAt ? "Sent" : "Not sent"}
                        </span>
                        {paid > 0 && (
                          <span className="rounded-full bg-forest px-2.5 py-1 font-semibold text-cream">
                            Paid {formatKES(paid)}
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
                        ? "added to the price"
                        : "taken from the seller's proceeds"}
                      .
                    </p>
                    {q.notes && (
                      <p className="whitespace-pre-line rounded-xl border border-line bg-cream p-3 text-sm text-ink">
                        {q.notes}
                      </p>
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

                    <div className="flex flex-wrap gap-3 border-t border-line pt-4">
                      {!q.sentAt && (
                        <form action={markSent}>
                          <input type="hidden" name="id" value={q.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-forest px-4 py-2 text-sm font-semibold text-forest hover:bg-mint"
                          >
                            Mark as sent
                          </button>
                        </form>
                      )}
                      <form action={deleteQuote}>
                        <input type="hidden" name="id" value={q.id} />
                        <ConfirmButton
                          message="Delete this quote? This cannot be undone."
                          className="rounded-lg border border-[#8B1E1E] px-4 py-2 text-sm font-semibold text-[#8B1E1E] hover:bg-[#F6E3E3]"
                        >
                          Delete
                        </ConfirmButton>
                      </form>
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