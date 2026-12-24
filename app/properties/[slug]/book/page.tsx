import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";

export const dynamic = "force-dynamic";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const { slug } = await params;
  const { sent, error } = await searchParams;

  const member = await getMember();
  if (!member) {
    redirect(`/login?next=${encodeURIComponent(`/properties/${slug}/book`)}`);
  }

  const property = await prisma.property.findUnique({
    where: { slug },
    select: { title: true, area: true, status: true },
  });

  if (!property || property.status === "PENDING" || property.status === "SOLD") {
    notFound();
  }

  const today = new Date().toISOString().slice(0, 10);

  if (sent) {
    return (
      <div className="mx-auto max-w-xl px-4 pb-16 pt-14">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest text-cream">
          <svg viewBox="0 0 16 16" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="mt-6 font-[family-name:var(--font-display)] text-3xl font-bold">
          Request received
        </h1>
        <p className="mt-4 leading-relaxed text-ink">
          Thank you. We have received your visit request for{" "}
          <strong>{property.title}</strong>. Our team will call you to confirm the date and time.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href={`/properties/${slug}`}
            className="rounded-xl bg-forest px-5 py-3 font-semibold text-cream hover:bg-deep"
          >
            Back to the plot
          </Link>
          <Link
            href="/properties"
            className="rounded-xl border border-forest px-5 py-3 font-semibold text-forest hover:bg-mint"
          >
            Browse our available land
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-10">
      <Link href={`/properties/${slug}`} className="text-sm font-semibold text-forest underline underline-offset-4">
        Back to the plot
      </Link>

      <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
        Book a visit
      </h1>
      <p className="mt-2 text-muted">
        {property.title}, {property.area}
      </p>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <form
          action="/api/bookings"
          method="post"
          className="space-y-4 rounded-2xl border border-line bg-sand p-5 md:p-6"
        >
          <input type="hidden" name="slug" value={slug} />

          <label className="block text-sm font-semibold text-ink">
            Full name
            <input name="name" type="text" required autoComplete="name" className={field} />
          </label>

          <label className="block text-sm font-semibold text-ink">
            Phone number (for confirmation)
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
            Email (optional)
            <input name="email" type="email" autoComplete="email" className={field} />
          </label>

          <label className="block text-sm font-semibold text-ink">
            Preferred visit date
            <input name="visitDate" type="date" min={today} required className={field} />
          </label>

          <label className="flex items-start gap-3 text-sm text-ink">
            <input name="terms" type="checkbox" required className="mt-1 h-4 w-4" />
            <span>
              I understand this site introduced me to this plot, and I agree to visit it
              through the site before arranging anything with the owner.
            </span>
          </label>

          <button
            type="submit"
            className="w-full rounded-xl bg-forest px-5 py-3.5 font-semibold text-cream hover:bg-deep"
          >
            Request visit
          </button>
        </form>

        <aside className="self-start rounded-2xl border border-line p-5">
          <h2 className="font-semibold text-ink">What happens next</h2>
          <ol className="mt-4 space-y-4 text-sm text-muted">
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">1</span>
              We receive your request.
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">2</span>
              We call you to confirm the date and time.
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">3</span>
              We take you to the land.
            </li>
          </ol>
          <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
            The exact location and the owner&apos;s details are shared only after we confirm your visit.
          </p>
        </aside>
      </div>
    </div>
  );
}