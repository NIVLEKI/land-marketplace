import Link from "next/link";
import PropertyCard from "@/components/PropertyCard";
import ComingSoon from "@/components/ComingSoon";

import { prisma, publicPropertySelect } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

const steps = [
  {
    title: "Pick a plot and book a visit",
    text: "Choose a date. We take you to the land and show you the boundaries, the access road and the neighbours.",
  },
  {
    title: "Talk price with the owner",
    text: "After the visit we connect you with the owner and the agreed price, so the price is not split between brokers.",
  },
  {
    title: "Close through a lawyer",
    text: "Payment and transfer go through a lawyer, so your money is protected until the title is yours.",
  },
];

const promises = [
  "Every plot visited and checked",
  "The owner's agreed price, no broker chain",
  "Closed through a lawyer",
];

export default async function HomePage() {
  const featured = await prisma.property.findMany({
    where: { status: "AVAILABLE" },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: publicPropertySelect,
  });

  return (
    <>
      {/* Hero: survey-map contour lines behind the headline */}
      <section className="relative overflow-hidden bg-deep text-cream">
        <svg
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full max-w-4xl opacity-25"
          viewBox="0 0 700 420"
          preserveAspectRatio="xMaxYMid slice"
          aria-hidden="true"
        >
          {[34, 68, 106, 148, 194, 244, 298, 356].map((r, i) => (
            <ellipse
              key={r}
              cx={470 + i * 4}
              cy={215}
              rx={r * 1.75}
              ry={r}
              fill="none"
              stroke="#D5E3D8"
              strokeOpacity={0.9 - i * 0.08}
              strokeWidth="1.4"
            />
          ))}
        </svg>

        <div className="relative mx-auto max-w-6xl px-4 pb-28 pt-14 md:pb-32 md:pt-20">
          <h1 className="max-w-2xl font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.1] sm:text-5xl md:text-6xl">
            Land in Othaya you can walk before you buy.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pale">
            Every plot is visited and checked by our team. You deal with the
            owner&apos;s agreed price, with no chain of brokers in between.
          </p>
        </div>
      </section>

      {/* Search card overlaps the hero */}
      <div className="relative z-10 mx-auto -mt-16 max-w-6xl px-4">
        <form
          action="/properties"
          method="get"
          className="grid gap-3 rounded-2xl border border-line bg-sand p-4 shadow-xl shadow-ink/10 sm:grid-cols-2 md:p-5 lg:grid-cols-4"
        >
          <label className="text-sm font-semibold text-ink">
            Area
            <select name="area" className={field} defaultValue="">
              <option value="">All areas</option>
              <option value="Chinga">Chinga</option>
              <option value="Muirungi">Muirungi</option>
              <option value="Othaya">Othaya town</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-ink">
            Minimum size
            <select name="minSize" className={field} defaultValue="">
              <option value="">Any size</option>
              <option value="0.125">1/8 acre</option>
              <option value="0.25">1/4 acre</option>
              <option value="0.5">1/2 acre</option>
              <option value="1">1 acre</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-ink">
            Maximum price
            <select name="maxPrice" className={field} defaultValue="">
              <option value="">Any price</option>
              <option value="1000000">KES 1,000,000</option>
              <option value="2000000">KES 2,000,000</option>
              <option value="4000000">KES 4,000,000</option>
              <option value="6000000">KES 6,000,000</option>
            </select>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-forest px-4 py-3 font-semibold text-cream hover:bg-deep sm:col-span-2 lg:col-span-1 lg:self-end"
          >
            Search land
          </button>
        </form>
      </div>

      <ul className="mx-auto mt-8 grid max-w-6xl gap-3 px-4 text-sm font-medium text-ink sm:grid-cols-3">
        {promises.map((item) => (
          <li key={item} className="flex items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-leaf" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>

      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            Newly listed
          </h2>
          <Link href="/properties" className="text-sm font-semibold text-forest underline underline-offset-4">
            See all land
          </Link>
        </div>

        {featured.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-line bg-sand p-6 text-muted">
            New plots are added after each of our visits. Check back soon.
          </p>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>

      <ComingSoon />

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-16">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          How buying works
        </h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-line bg-sand p-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-sm font-bold text-cream">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex flex-col gap-5 rounded-2xl bg-forest p-8 text-cream md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
              Ready to see a plot for yourself?
            </h2>
            <p className="mt-2 max-w-lg text-pale">
              Pick a plot, choose a date, and we will take you there.
            </p>
          </div>
          <Link
            href="/properties"
            className="shrink-0 rounded-xl bg-cream px-6 py-3 text-center font-semibold text-ink hover:bg-mint"
          >
            Browse our available land
          </Link>
        </div>
      </section>
    </>
  );
}