import Link from "next/link";
import PropertyCard from "@/components/PropertyCard";
import { prisma, publicPropertySelect } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featured = await prisma.property.findMany({
    where: { status: "AVAILABLE" },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: publicPropertySelect,
  });

  return (
    <>
      <section className="bg-[#14391F] text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
          <h1 className="max-w-2xl font-[family-name:var(--font-display)] text-4xl font-bold leading-tight md:text-5xl">
            Land in Othaya you can walk before you buy.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-[#D5E3D8]">
            Every plot is visited and checked by our team. You deal with the
            owner&apos;s agreed price, with no chain of brokers in between.
          </p>

          <form
            action="/properties"
            method="get"
            className="mt-8 grid gap-3 rounded-lg bg-[#FFFCF4] p-4 text-[#111111] md:grid-cols-4"
          >
            <label className="text-sm font-medium">
              Area
              <select
                name="area"
                className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2"
                defaultValue=""
              >
                <option value="">All areas</option>
                <option value="Chinga">Chinga</option>
                <option value="Muirungi">Muirungi</option>
                <option value="Othaya">Othaya town</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Minimum size
              <select
                name="minSize"
                className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2"
                defaultValue=""
              >
                <option value="">Any size</option>
                <option value="0.125">1/8 acre</option>
                <option value="0.25">1/4 acre</option>
                <option value="0.5">1/2 acre</option>
                <option value="1">1 acre</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Maximum price
              <select
                name="maxPrice"
                className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2"
                defaultValue=""
              >
                <option value="">Any price</option>
                <option value="1000000">KES 1,000,000</option>
                <option value="2000000">KES 2,000,000</option>
                <option value="4000000">KES 4,000,000</option>
                <option value="6000000">KES 6,000,000</option>
              </select>
            </label>
            <button
              type="submit"
              className="self-end rounded bg-[#1B4D2E] px-4 py-2.5 font-semibold text-white hover:bg-[#14391F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D2E]"
            >
              Search land
            </button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            Newly listed
          </h2>
          <Link
            href="/properties"
            className="text-sm font-medium text-[#1B4D2E] underline"
          >
            See all land
          </Link>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {featured.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          How buying works
        </h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          <li className="rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5">
            <h3 className="font-semibold">Pick a plot and book a visit</h3>
            <p className="mt-2 text-sm text-[#55584F]">
              Choose a date. We take you to the land and show you the
              boundaries, the access road and the neighbours.
            </p>
          </li>
          <li className="rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5">
            <h3 className="font-semibold">Talk price with the owner</h3>
            <p className="mt-2 text-sm text-[#55584F]">
              After the visit we connect you with the owner and the agreed
              price, so the price is not split between brokers.
            </p>
          </li>
          <li className="rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5">
            <h3 className="font-semibold">Close through a lawyer</h3>
            <p className="mt-2 text-sm text-[#55584F]">
              Payment and transfer go through a lawyer, so your money is
              protected until the title is yours.
            </p>
          </li>
        </ol>
      </section>
    </>
  );
}
