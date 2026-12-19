import Link from "next/link";
import type { Prisma } from "@prisma/client";
import PropertyCard from "@/components/PropertyCard";
import { prisma, publicPropertySelect } from "@/lib/prisma";

export const dynamic = "force-dynamic";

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

  const properties = await prisma.property.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: publicPropertySelect,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
        Land for sale in Othaya
      </h1>

      <form
        method="get"
        className="mt-6 grid gap-3 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-4 md:grid-cols-5"
      >
        <label className="text-sm font-medium">
          Area
          <select
            name="area"
            defaultValue={area ?? ""}
            className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2"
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
            defaultValue={minSize ?? ""}
            className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2"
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
            defaultValue={maxPrice ?? ""}
            className="mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2"
          >
            <option value="">Any price</option>
            <option value="1000000">KES 1,000,000</option>
            <option value="2000000">KES 2,000,000</option>
            <option value="4000000">KES 4,000,000</option>
            <option value="6000000">KES 6,000,000</option>
          </select>
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
          <input
            type="checkbox"
            name="verified"
            value="1"
            defaultChecked={verified === "1"}
          />
          Visited and verified only
        </label>
        <button
          type="submit"
          className="self-end rounded bg-[#1B4D2E] px-4 py-2.5 font-semibold text-white hover:bg-[#14391F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D2E]"
        >
          Apply filters
        </button>
      </form>

      <p className="mt-6 text-sm text-[#55584F]">
        {properties.length} {properties.length === 1 ? "plot" : "plots"} found
      </p>

      {properties.length === 0 ? (
        <div className="mt-4 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-8 text-center">
          <p className="font-medium">Ooops!! No plots match these filters.</p>
          <Link
            href="/properties"
            className="mt-2 inline-block text-sm text-[#1B4D2E] underline"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}
