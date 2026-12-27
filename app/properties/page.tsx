import Link from "next/link";
import type { Prisma } from "@prisma/client";
import PropertyCard from "@/components/PropertyCard";
import { prisma, publicPropertySelect } from "@/lib/prisma";
import {
  KENYA_COUNTIES,
  PRICE_OPTIONS,
  SIZE_OPTIONS,
  SORT_OPTIONS,
} from "@/lib/format";

export const dynamic = "force-dynamic";
import { soldCutoff } from "@/lib/sale";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

type SearchParams = Promise<{
  county?: string;
  q?: string;
  minSize?: string;
  maxPrice?: string;
  verified?: string;
  sort?: string;
}>;

const ORDER: Record<string, Prisma.PropertyOrderByWithRelationInput> = {
  newest: { createdAt: "desc" },
  price_asc: { publicPrice: "asc" },
  price_desc: { publicPrice: "desc" },
  size_desc: { sizeAcres: "desc" },
};

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const county = KENYA_COUNTIES.includes(params.county ?? "") ? params.county! : "";
  const q = (params.q ?? "").trim().slice(0, 60);
  const minSize = params.minSize;
  const maxPrice = params.maxPrice;
  const verified = params.verified === "1";
  const sort = params.sort && ORDER[params.sort] ? params.sort : "newest";

  const cutoff = await soldCutoff();
  const where: Prisma.PropertyWhereInput = {
    // Available plots, plus plots sold within the SOLD-mark period
    AND: [
      {
        OR: [
          { status: { in: ["AVAILABLE", "UNDER_OFFER"] } },
          { status: "SOLD", soldAt: { gte: cutoff } },
        ],
      },
    ],
  };
  if (county) where.county = { equals: county, mode: "insensitive" };
  if (q) {
    where.OR = [
      { area: { contains: q, mode: "insensitive" } },
      { town: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
    ];
  }
  if (minSize && !Number.isNaN(Number(minSize))) where.sizeAcres = { gte: Number(minSize) };
  if (maxPrice && !Number.isNaN(Number(maxPrice))) where.publicPrice = { lte: Number(maxPrice) };
  if (verified) where.verified = true;

  const hasFilters = Boolean(county || q || minSize || maxPrice || verified);

  const properties = await prisma.property.findMany({
    where,
    orderBy: ORDER[sort],
    select: publicPropertySelect,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
        {county ? `Land for sale in ${county}` : "Land for sale in Kenya"}
      </h1>

      <form
        method="get"
        className="mt-6 grid gap-3 rounded-2xl border border-line bg-sand p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-4"
      >
        <label className="text-sm font-semibold text-ink">
          County
          <select name="county" defaultValue={county} className={field}>
            <option value="">All counties</option>
            {KENYA_COUNTIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Town or area
          <input
            name="q"
            type="text"
            defaultValue={q}
            placeholder="For example Kitengela"
            className={field}
          />
        </label>
        <label className="text-sm font-semibold text-ink">
          Minimum size
          <select name="minSize" defaultValue={minSize ?? ""} className={field}>
            <option value="">Any size</option>
            {SIZE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Maximum price
          <select name="maxPrice" defaultValue={maxPrice ?? ""} className={field}>
            <option value="">Any price</option>
            {PRICE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Sort by
          <select name="sort" defaultValue={sort} className={field}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2.5 self-end rounded-xl border border-line bg-cream px-3.5 py-3 text-sm font-medium text-ink">
          <input
            type="checkbox"
            name="verified"
            value="1"
            defaultChecked={verified}
            className="h-4 w-4"
          />
          Visited and verified only
        </label>
        <div className="flex items-center gap-4 sm:col-span-2 self-end">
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