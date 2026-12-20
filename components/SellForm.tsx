"use client";

import { useState } from "react";
import { KENYA_COUNTIES, titleLabels } from "@/lib/format";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

const TITLE_TYPES = ["TITLE_DEED", "LEASE", "ALLOTMENT_LETTER", "OTHER"];

export default function SellForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; // keep it before the await below
    const data = new FormData(form);

    setStatus("sending");
    setError("");

    try {
      const res = await fetch("/api/sell", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          phone: data.get("phone"),
          email: data.get("email"),
          county: data.get("county"),
          town: data.get("town"),
          sizeAcres: data.get("sizeAcres"),
          titleType: data.get("titleType"),
          askingPrice: data.get("askingPrice"),
          description: data.get("description"),
          confirmOwnership: data.get("confirmOwnership") === "on",
          website: data.get("website"), // hidden trap field for bots
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      form.reset();
      setStatus("sent");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("We could not send your details. Check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <section className="self-start rounded-2xl border border-line bg-sand p-6 md:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-cream">
          <svg viewBox="0 0 16 16" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold">
          Land details received
        </h2>
        <p className="mt-3 text-ink">
          Thank you. Our team will call you to discuss your land, arrange a visit and agree the price.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-5 text-sm font-semibold text-forest underline underline-offset-4"
        >
          Send another plot
        </button>
      </section>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-line bg-sand p-5 md:p-6"
    >
      {status === "error" && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-sm text-cream">
          {error}
        </p>
      )}

      {/* Hidden trap: real people never see or fill this */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <h2 className="font-semibold text-ink">About you</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          Full name
          <input name="name" type="text" required autoComplete="name" className={field} />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Phone number
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="0712 345 678"
            className={field}
          />
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-2">
          Email (optional)
          <input name="email" type="email" autoComplete="email" className={field} />
        </label>
      </div>

      <h2 className="pt-2 font-semibold text-ink">About the land</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          County
          <select name="county" required defaultValue="" className={field}>
            <option value="" disabled>
              Choose a county
            </option>
            {KENYA_COUNTIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Town or area
          <input name="town" type="text" required className={field} />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Size in acres
          <input
            name="sizeAcres"
            type="number"
            step="0.001"
            min="0.001"
            required
            placeholder="0.25"
            className={field}
          />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Title type
          <select name="titleType" required defaultValue="TITLE_DEED" className={field}>
            {TITLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {titleLabels[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-2">
          Your asking price (KES)
          <input
            name="askingPrice"
            type="number"
            min="10000"
            step="1000"
            required
            placeholder="3000000"
            className={field}
          />
        </label>
        <label className="block text-sm font-semibold text-ink sm:col-span-2">
          Anything buyers should know (optional)
          <textarea
            name="description"
            rows={3}
            maxLength={1500}
            placeholder="Access road, water, electricity, neighbours"
            className={field}
          />
        </label>
      </div>

      <label className="flex items-start gap-3 text-sm text-ink">
        <input name="confirmOwnership" type="checkbox" required className="mt-1 h-4 w-4" />
        <span>
          I confirm that I own this land or am authorised to sell it.
        </span>
      </label>

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-xl bg-forest px-5 py-3.5 font-semibold text-cream hover:bg-deep disabled:opacity-60"
      >
        {status === "sending" ? "Sending..." : "Send my land details"}
      </button>
    </form>
  );
}