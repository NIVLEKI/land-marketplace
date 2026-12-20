"use client";

import { useState } from "react";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export default function InquiryForm({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; // keep it before the await below
    const data = new FormData(form);

    setStatus("sending");
    setError("");

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: data.get("name"),
          phone: data.get("phone"),
          message: data.get("message"),
          website: data.get("website"), // hidden trap field for bots
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }

      form.reset();
      setStatus("sent");
    } catch {
      setError("We could not send your question. Check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <section id="inquiry" className="mt-8 rounded-2xl border border-line bg-sand p-6">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
          Question received
        </h2>
        <p className="mt-2 text-ink">
          Thank you. We will call you back about {title}.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 text-sm font-semibold text-forest underline underline-offset-4"
        >
          Ask another question
        </button>
      </section>
    );
  }

  return (
    <section id="inquiry" className="mt-8 rounded-2xl border border-line bg-sand p-6">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
        Ask about this plot
      </h2>
      <p className="mt-1 text-sm text-muted">
        Not ready to book a visit? Send a question and we will call you back.
      </p>

      {status === "error" && (
        <p role="alert" className="mt-4 rounded-xl bg-ink px-4 py-3 text-sm text-cream">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        {/* Hidden trap: real people never see or fill this */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <label className="block text-sm font-semibold text-ink">
          Your name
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

        <label className="block text-sm font-semibold text-ink">
          Your question
          <textarea name="message" rows={3} required maxLength={1000} className={field} />
        </label>

        <button
          type="submit"
          disabled={status === "sending"}
          className="w-full rounded-xl bg-forest px-5 py-3 font-semibold text-cream hover:bg-deep disabled:opacity-60"
        >
          {status === "sending" ? "Sending..." : "Send question"}
        </button>
      </form>
    </section>
  );
}