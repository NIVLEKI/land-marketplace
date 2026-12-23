"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  applicableRules,
  buildLines,
  commissionPayer,
  computeTotals,
  type CommissionModeValue,
  type Payer,
  type QuoteLine,
  type RuleLite,
} from "@/lib/fees";
import { buildQuoteMessage, toWhatsAppNumber } from "@/lib/quote-message";
import { formatKES } from "@/lib/format";
import CopyButton from "@/components/admin/CopyButton";

type Props = {
  plot: {
    id: string;
    title: string;
    county: string;
    ownerPrice: number;
    publicPrice: number;
  };
  booking: { id: string; name: string; phone: string } | null;
  rules: RuleLite[];
  action: (form: FormData) => Promise<void>;
};

const input =
  "mt-1 w-full rounded-lg border border-line bg-cream px-3 py-2 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export default function QuoteCalculator({ plot, booking, rules, action }: Props) {
  const matching = useMemo(() => applicableRules(rules, plot.county), [rules, plot.county]);

  const [mode, setMode] = useState<CommissionModeValue>("DEDUCT_FROM_SELLER");
  const [lines, setLines] = useState<QuoteLine[]>(() =>
    buildLines(matching, plot.ownerPrice, "DEDUCT_FROM_SELLER")
  );
  const [clientName, setClientName] = useState(booking?.name ?? "");
  const [clientPhone, setClientPhone] = useState(booking?.phone ?? "");
  const [notes, setNotes] = useState("");
  const [audience, setAudience] = useState<Payer>(booking ? "BUYER" : "SELLER");

  const totals = useMemo(
    () => computeTotals(plot.ownerPrice, lines, plot.publicPrice),
    [plot.ownerPrice, plot.publicPrice, lines]
  );

  const message = useMemo(
    () =>
      buildQuoteMessage({
        audience,
        clientName,
        plotTitle: plot.title,
        ownerPrice: plot.ownerPrice,
        listedPrice: plot.publicPrice,
        lines,
        totals,
      }),
    [audience, clientName, plot.title, plot.ownerPrice, plot.publicPrice, lines, totals]
  );

  const whatsapp = toWhatsAppNumber(clientPhone);

  function changeMode(next: CommissionModeValue) {
    setMode(next);
    // Only the commission lines move to the other side; nothing else is touched
    setLines((current) =>
      current.map((l) =>
        l.category === "COMMISSION" ? { ...l, payer: commissionPayer(next) } : l
      )
    );
  }

  function updateLine(index: number, patch: Partial<QuoteLine>) {
    setLines((current) => current.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function removeLine(index: number) {
    setLines((current) => current.filter((_, i) => i !== index));
  }

  function addLine() {
    setLines((current) => [
      ...current,
      { label: "", payer: "BUYER", amount: 0, revenue: true, category: "OTHER" },
    ]);
  }

  function resetLines() {
    setLines(buildLines(matching, plot.ownerPrice, mode));
  }

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="propertyId" value={plot.id} />
      <input type="hidden" name="bookingId" value={booking?.id ?? ""} />
      <input type="hidden" name="commissionMode" value={mode} />
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />

      <section className="rounded-2xl border border-line bg-sand p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">{plot.title}</h2>
        <p className="mt-1 text-sm text-muted">{plot.county} County</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-cream p-3">
            <dt className="text-xs text-muted">Owner price</dt>
            <dd className="mt-0.5 font-semibold text-ink">{formatKES(plot.ownerPrice)}</dd>
          </div>
          <div className="rounded-xl border border-line bg-cream p-3">
            <dt className="text-xs text-muted">Price shown to buyers on the site</dt>
            <dd className="mt-0.5 font-semibold text-ink">{formatKES(plot.publicPrice)}</dd>
          </div>
        </dl>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-ink">
            Client name
            <input
              name="clientName"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className={input}
            />
          </label>
          <label className="text-sm font-semibold text-ink">
            Client phone
            <input
              name="clientPhone"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              className={input}
            />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-sand p-5">
        <h2 className="text-lg font-bold">Commission</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["DEDUCT_FROM_SELLER", "Taken from the seller's proceeds", "The buyer pays the listed price for the plot."],
              ["ADD_TO_PRICE", "Charged to the buyer on top", "The commission is added to the buyer total, above the listed price."],
            ] as const
          ).map(([value, title, hint]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-xl border p-4 ${
                mode === value ? "border-forest bg-mint" : "border-line bg-cream"
              }`}
            >
              <input
                type="radio"
                name="modeChoice"
                checked={mode === value}
                onChange={() => changeMode(value)}
                className="mr-2"
              />
              <span className="font-semibold text-ink">{title}</span>
              <span className="mt-1 block text-sm text-muted">{hint}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-sand p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Quote lines</h2>
          <div className="flex gap-3 text-sm font-semibold">
            <button type="button" onClick={resetLines} className="text-forest underline underline-offset-4">
              Reset to the fee rules
            </button>
            <button type="button" onClick={addLine} className="text-forest underline underline-offset-4">
              Add a line
            </button>
          </div>
        </div>

        {matching.length === 0 && (
          <p className="mt-3 rounded-xl border border-line bg-cream p-4 text-sm text-muted">
            No active fee rules apply to this county.{" "}
            <Link href="/admin/fees" className="font-semibold text-forest underline">
              Open the Fees page
            </Link>{" "}
            to add or switch on rules, or add custom lines here.
          </p>
        )}

        <ul className="mt-4 space-y-3">
          {lines.map((line, i) => (
            <li key={i} className="rounded-xl border border-line bg-cream p-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_130px_160px]">
                <label className="text-xs font-semibold text-muted">
                  Label
                  <input
                    value={line.label}
                    onChange={(e) => updateLine(i, { label: e.target.value })}
                    className={input}
                  />
                </label>
                <label className="text-xs font-semibold text-muted">
                  Who pays
                  <select
                    value={line.payer}
                    onChange={(e) => updateLine(i, { payer: e.target.value as Payer })}
                    className={input}
                  >
                    <option value="BUYER">Buyer</option>
                    <option value="SELLER">Seller</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-muted">
                  Amount (KES)
                  <input
                    type="number"
                    min="0"
                    value={line.amount}
                    onChange={(e) =>
                      updateLine(i, { amount: Math.max(0, Math.round(Number(e.target.value) || 0)) })
                    }
                    className={input}
                  />
                </label>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-ink">
                  <input
                    type="checkbox"
                    checked={line.revenue}
                    onChange={(e) => updateLine(i, { revenue: e.target.checked })}
                  />
                  Counts as our revenue
                </label>
                <button
                  type="button"
                  onClick={() => removeLine(i)}
                  className="font-semibold text-[#8B1E1E] underline underline-offset-4"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>

        {lines.length === 0 && (
          <p className="mt-3 text-sm text-muted">No lines yet. Add one, or reset to the fee rules.</p>
        )}
      </section>

      <section className="rounded-2xl border border-forest bg-mint p-5">
        <h2 className="text-lg font-bold text-ink">Result</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-cream p-4">
            <dt className="text-xs text-muted">Buyer pays in total</dt>
            <dd className="mt-1 text-xl font-bold text-forest">{formatKES(totals.buyerTotal)}</dd>
          </div>
          <div className="rounded-xl bg-cream p-4">
            <dt className="text-xs text-muted">Seller receives</dt>
            <dd className="mt-1 text-xl font-bold text-forest">{formatKES(totals.sellerNet)}</dd>
          </div>
          <div className="rounded-xl bg-cream p-4">
            <dt className="text-xs text-muted">Our revenue</dt>
            <dd className="mt-1 text-xl font-bold text-forest">{formatKES(totals.ourRevenue)}</dd>
          </div>
        </dl>

        {totals.builtIn !== 0 && (
          <p className="mt-3 rounded-xl border border-forest/40 bg-cream p-3 text-sm text-ink">
            The listed price of this plot is {formatKES(plot.publicPrice)} and the owner price is{" "}
            {formatKES(plot.ownerPrice)}. The difference, {formatKES(totals.builtIn)}, is already built
            into the listed price and is included in our revenue above.
            {lines.some((l) => l.category === "COMMISSION" && l.amount > 0) &&
              " A commission line is also active, so check that you are not charging twice."}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-sand p-5">
        <h2 className="text-lg font-bold">Message to send</h2>
        <p className="mt-1 text-sm text-muted">
          This message is private to the requester. It never appears on the site.
        </p>

        <div className="mt-3 flex gap-2">
          {(["BUYER", "SELLER"] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAudience(a)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${
                audience === a ? "bg-forest text-cream" : "border border-line bg-cream text-ink"
              }`}
            >
              {a === "BUYER" ? "For the buyer" : "For the seller"}
            </button>
          ))}
        </div>

        <textarea
          readOnly
          value={message}
          rows={10}
          className="mt-3 w-full rounded-xl border border-line bg-cream p-3 text-sm text-ink"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <CopyButton text={message} />
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-forest px-3 py-1.5 text-sm font-semibold text-cream hover:bg-deep"
            >
              Open in WhatsApp
            </a>
          ) : (
            <span className="text-sm text-muted">Enter a valid Kenyan phone number for the WhatsApp link.</span>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-sand p-5">
        <label className="block text-sm font-semibold text-ink">
          Internal notes (not sent to anyone)
          <textarea
            name="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            className={input}
          />
        </label>
        <button
          type="submit"
          className="mt-4 rounded-xl bg-forest px-6 py-3 font-semibold text-cream hover:bg-deep"
        >
          Save quote
        </button>
      </section>
    </form>
  );
}