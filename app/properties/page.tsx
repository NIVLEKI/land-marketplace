import Link from "next/link";
import type { Prisma } from "@prisma/client";
import PropertyCard from "@/components/PropertyCard";
import { prisma, publicPropertySelect } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

type SearchParams = Promise<{
  area?: string;
  minSize?: string;
  maxPrice?: string;
  verified?: string;
}>;

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { area, minSize, maxPrice, verified } = await searchParams;

  const where: Prisma.PropertyWhereInput = {
    status: { in: ["AVAILABLE", "UNDER_OFFER"] },
  };
  if (area) where.area = { contains: area, mode: "insensitive" };
  if (minSize && !Number.isNaN(Number(minSize)))
    where.sizeAcres = { gte: Number(minSize) };
  if (maxPrice && !Number.isNaN(Number(maxPrice)))
    where.publicPrice = { lte: Number(maxPrice) };
  if (verified === "1") where.verified = true;

  const hasFilters = Boolean(area || minSize || maxPrice || verified === "1");

  const properties = await prisma.property.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: publicPropertySelect,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
        Land for sale in Othaya
      </h1>

      <form
        method="get"
        className="mt-6 grid gap-3 rounded-2xl border border-line bg-sand p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-5"
      >
        <label className="text-sm font-semibold text-ink">
          Area
          <select name="area" defaultValue={area ?? ""} className={field}>
            <option value="">All areas</option>
            <option value="Chinga">Chinga</option>
            <option value="Muirungi">Muirungi</option>
            <option value="Othaya">Othaya town</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Minimum size
          <select name="minSize" defaultValue={minSize ?? ""} className={field}>
            <option value="">Any size</option>
            <option value="0.125">1/8 acre</option>
            <option value="0.25">1/4 acre</option>
            <option value="0.5">1/2 acre</option>
            <option value="1">1 acre</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Maximum price
          <select name="maxPrice" defaultValue={maxPrice ?? ""} className={field}>
            <option value="">Any price</option>
            <option value="1000000">KES 1,000,000</option>
            <option value="2000000">KES 2,000,000</option>
            <option value="4000000">KES 4,000,000</option>
            <option value="6000000">KES 6,000,000</option>
          </select>
        </label>
        <label className="flex items-center gap-2.5 self-end rounded-xl border border-line bg-cream px-3.5 py-3 text-sm font-medium text-ink">
          <input
            type="checkbox"
            name="verified"
            value="1"
            defaultChecked={verified === "1"}
            className="h-4 w-4"
          />
          Visited and verified only
        </label>
        <div className="flex items-center gap-4 sm:col-span-2 lg:col-span-1 lg:self-end">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-forest px-4 py-3 font-semibold text-cream hover:bg-deep"
          >
            Apply filters
          </button>
          {hasFilters && (
            <Link href="/properties" className="text-sm font-semibold text-forest underline underline-offset-4">
              Clear filters
            </Link>
          )}
        </div>
      </form>

      <p className="mt-6 text-sm text-muted">
        {properties.length} {properties.length === 1 ? "plot" : "plots"} found
      </p>

      {properties.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-line bg-sand p-8 text-center">
          <p className="font-medium text-ink">No plots match these filters.</p>
          <Link href="/properties" className="mt-2 inline-block text-sm font-semibold text-forest underline underline-offset-4">
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}