import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/format";
import { CONTACT, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: `Contact | ${SITE_NAME}`,
  description: "Talk to our team about a plot, a visit or a question.",
};

const cardClass =
  "block rounded-2xl border border-line bg-sand p-6 transition-colors hover:border-forest";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
        Talk to us
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Ask about a plot, a visit or the buying process. We will answer you
        directly.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <a
          href={whatsappLink("Hello, I would like to ask about a plot.")}
          target="_blank"
          rel="noopener noreferrer"
          className={cardClass}
        >
          <h2 className="font-semibold text-ink">WhatsApp</h2>
          <p className="mt-2 text-lg font-bold text-forest">{CONTACT.phoneDisplay}</p>
          <p className="mt-2 text-sm text-muted">Message us about a plot or a visit.</p>
        </a>

        <a href={`tel:${CONTACT.phoneLink}`} className={cardClass}>
          <h2 className="font-semibold text-ink">Call</h2>
          <p className="mt-2 text-lg font-bold text-forest">{CONTACT.phoneDisplay}</p>
          <p className="mt-2 text-sm text-muted">Speak to our team.</p>
        </a>

        <a href={`mailto:${CONTACT.email}`} className={cardClass}>
          <h2 className="font-semibold text-ink">Email</h2>
          <p className="mt-2 break-all text-lg font-bold text-forest">{CONTACT.email}</p>
          <p className="mt-2 text-sm text-muted">Write to us with any question.</p>
        </a>
      </div>

      <section className="mt-10 rounded-2xl border border-line p-6">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
          Where we work
        </h2>
        <p className="mt-2 text-ink">{CONTACT.workArea}</p>
        <p className="mt-2 text-sm text-muted">
          Every plot is visited by our team before it is listed, and we take you
          to the land when you book a visit.
        </p>
        <Link
          href="/properties"
          className="mt-5 inline-block rounded-xl bg-forest px-5 py-3 font-semibold text-cream hover:bg-deep"
        >
          Browse our available land
        </Link>
      </section>
    </div>
  );
}