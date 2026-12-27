import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { computeTotals, type QuoteLine, type RuleLite } from "@/lib/fees";
import QuoteCalculator from "@/components/admin/QuoteCalculator";

export const dynamic = "force-dynamic";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

// Never trust the browser: check every line again on the server
function parseLines(raw: unknown): QuoteLine[] | null {
  if (!Array.isArray(raw) || raw.length > 30) return null;
  const lines: QuoteLine[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const l = item as Record<string, unknown>;
    const label = typeof l.label === "string" ? l.label.trim().slice(0, 120) : "";
    const amount = Math.round(Number(l.amount));
    if (l.payer !== "BUYER" && l.payer !== "SELLER") return null;
    if (!Number.isFinite(amount) || amount < 0 || amount > 2_000_000_000) return null;
    lines.push({
      label: label || "Fee",
      payer: l.payer,
      amount,
      revenue: l.revenue === true,
      ruleId: typeof l.ruleId === "string" ? l.ruleId : undefined,
      category: typeof l.category === "string" ? l.category : undefined,
    });
  }
  return lines;
}

export default async function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ booking?: string; plot?: string; error?: string }>;
}) {
  const { booking: bookingId, plot: plotSlug, error } = await searchParams;

  async function saveQuote(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");

    const propertyId = String(form.get("propertyId") ?? "");
    const bookingRef = String(form.get("bookingId") ?? "") || null;
    const mode =
      String(form.get("commissionMode") ?? "") === "ADD_TO_PRICE"
        ? "ADD_TO_PRICE"
        : "DEDUCT_FROM_SELLER";
    const clientName = String(form.get("clientName") ?? "").trim().slice(0, 120) || null;
    const clientPhone = String(form.get("clientPhone") ?? "").trim().slice(0, 30) || null;
    const notes = String(form.get("notes") ?? "").trim().slice(0, 1000) || null;

    const back = bookingRef
      ? `/admin/quotes/new?booking=${bookingRef}`
      : `/admin/quotes/new`;
    const fail = (message: string) =>
      redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`);

    let rawLines: unknown;
    try {
      rawLines = JSON.parse(String(form.get("lines") ?? "[]"));
    } catch {
      return fail("The quote lines could not be read");
    }
    const lines = parseLines(rawLines);
    if (!lines || lines.length === 0) return fail("Add at least one quote line");

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, title: true, ownerPrice: true, publicPrice: true, ownerId: true, status: true },
    });
    if (!property) return fail("That plot was not found");
    if (property.status === "SOLD") return fail("This plot has been sold, so no new quote can be made for it");

    // Both prices always come from the database, never from the browser
    const totals = computeTotals(property.ownerPrice, lines, property.publicPrice);
    const bookingRow = bookingRef
      ? await prisma.visitBooking.findUnique({ where: { id: bookingRef }, select: { userId: true } })
      : null;

    const quote = await prisma.quote.create({
      data: {
        propertyId: property.id,
        bookingId: bookingRef,
        plotTitle: property.title,
        clientName,
        clientPhone,
        ownerPrice: property.ownerPrice,
        purpose: bookingRef ? "VISIT" : "SALE",
        commissionMode: mode,
        lines: lines as unknown as Prisma.InputJsonValue,
        buyerTotal: totals.buyerTotal,
        sellerNet: totals.sellerNet,
        ourRevenue: totals.ourRevenue,
        notes,
        userId: bookingRow?.userId ?? property.ownerId,
      },
    });

    if (bookingRef) {
      await prisma.visitBooking.updateMany({
        where: { id: bookingRef, status: "REQUESTED" },
        data: { status: "QUOTED" },
      });
    }

    redirect(`/admin/quotes?ok=${encodeURIComponent("Quote saved")}&open=${quote.id}`);
  }

  // Work out which plot (and which request) this quote is for
  const booking = bookingId
    ? await prisma.visitBooking.findUnique({
        where: { id: bookingId },
        include: { property: true },
      })
    : null;
  const property =
    booking?.property ??
    (plotSlug ? await prisma.property.findUnique({ where: { slug: plotSlug } }) : null);

  // No plot chosen yet: let the admin pick one
  if (!property) {
    const [plots, openRequests] = await Promise.all([
      prisma.property.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { slug: true, title: true, county: true },
      }),
      prisma.visitBooking.findMany({
        where: { status: "REQUESTED" },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { property: { select: { title: true } } },
      }),
    ]);

    return (
      <div className="space-y-8">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">New quote</h1>

        <form method="get" className="rounded-2xl border border-line bg-sand p-5">
          <label className="block text-sm font-semibold text-ink">
            Choose a plot
            <select name="plot" required defaultValue="" className={field}>
              <option value="" disabled>
                Choose a plot
              </option>
              {plots.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title} ({p.county})
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="mt-4 rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
          >
            Continue
          </button>
        </form>

        {openRequests.length > 0 && (
          <section>
            <h2 className="text-lg font-bold">Requests waiting for a quote</h2>
            <ul className="mt-3 space-y-2">
              {openRequests.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/admin/quotes/new?booking=${b.id}`}
                    className="block rounded-xl border border-line bg-sand p-4 text-sm hover:border-forest"
                  >
                    <span className="font-semibold text-ink">{b.buyerName}</span>
                    <span className="text-muted">, {b.property.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const ruleRows = await prisma.feeRule.findMany();
  const rules: RuleLite[] = ruleRows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    payer: r.payer,
    method: r.method,
    value: r.value,
    minAmount: r.minAmount,
    maxAmount: r.maxAmount,
    county: r.county,
    active: r.active,
    notes: r.notes,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">New quote</h1>
        <Link href="/admin/quotes" className="text-sm font-semibold text-forest underline underline-offset-4">
          All quotes
        </Link>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      <QuoteCalculator
        plot={{
          id: property.id,
          title: property.title,
          county: property.county,
          ownerPrice: property.ownerPrice,
          publicPrice: property.publicPrice,
        }}
        booking={
          booking
            ? { id: booking.id, name: booking.buyerName, phone: booking.buyerPhone }
            : null
        }
        rules={rules}
        action={saveQuote}
      />
    </div>
  );
}