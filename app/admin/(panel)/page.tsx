import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deletePlot } from "@/lib/admin-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import StatusBadge from "@/components/admin/StatusBadge";
import PendingListingsCard from "@/components/admin/PendingListingsCard";
import { formatKES, formatSize, titleLabels } from "@/lib/format";
import { markPlotSoldAction } from "@/lib/sale-actions";

export const dynamic = "force-dynamic";

const STATUSES = ["PENDING", "AVAILABLE", "UNDER_OFFER", "SOLD"] as const;
type PlotStatus = (typeof STATUSES)[number];

const SORTS = {
  attention: {
    label: "Needs attention first",
    order: [{ status: "asc" }, { createdAt: "desc" }],
  },
  newest: { label: "Newest first", order: [{ createdAt: "desc" }] },
  oldest: { label: "Oldest first", order: [{ createdAt: "asc" }] },
  price_desc: { label: "Price, high to low", order: [{ publicPrice: "desc" }] },
  price_asc: { label: "Price, low to high", order: [{ publicPrice: "asc" }] },
  county: { label: "County, A to Z", order: [{ county: "asc" }, { town: "asc" }] },
} satisfies Record<
  string,
  { label: string; order: Prisma.PropertyOrderByWithRelationInput[] }
>;
type SortKey = keyof typeof SORTS;

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export default async function AdminPlotsPage({
  searchParams,
}: {
  searchParams: Promise<{
    ok?: string;
    error?: string;
    q?: string;
    status?: string;
    sort?: string;
  }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 60);
  const status = STATUSES.includes(params.status as PlotStatus)
    ? (params.status as PlotStatus)
    : "";
  const sort: SortKey = params.sort && params.sort in SORTS ? (params.sort as SortKey) : "attention";

  const where: Prisma.PropertyWhereInput = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { county: { contains: q, mode: "insensitive" } },
      { town: { contains: q, mode: "insensitive" } },
      { area: { contains: q, mode: "insensitive" } },
    ];
  }

  const [plots, totalPlots, available, pending, newBookings, inquiryCount] =
    await Promise.all([
      prisma.property.findMany({
        where,
        orderBy: SORTS[sort].order,
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          _count: { select: { images: true, bookings: true, inquiries: true } },
        },
      }),
      prisma.property.count(),
      prisma.property.count({ where: { status: "AVAILABLE" } }),
      prisma.property.count({ where: { status: "PENDING" } }),
      prisma.visitBooking.count({ where: { status: "REQUESTED" } }),
      prisma.inquiry.count(),
    ]);

  const stats = [
    { label: "Plots", value: totalPlots },
    { label: "Available", value: available },
    { label: "Seller requests", value: pending },
    { label: "New visit requests", value: newBookings },
    { label: "Inquiries", value: inquiryCount },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">Plots</h1>
        <Link
          href="/admin/properties/new"
          className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
        >
          New plot
        </Link>
      </div>

      {params.ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{params.ok}</p>}
      {params.error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {params.error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-sand p-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-1 text-3xl font-bold text-forest">{s.value}</p>
          </div>
        ))}
      </div>

      {pending > 0 && <PendingListingsCard />}

      <form
        method="get"
        className="grid gap-3 rounded-2xl border border-line bg-sand p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="text-sm font-semibold text-ink">
          Search
          <input
            name="q"
            type="text"
            defaultValue={q}
            placeholder="Title, county or town"
            className={field}
          />
        </label>
        <label className="text-sm font-semibold text-ink">
          Status
          <select name="status" defaultValue={status} className={field}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          Sort by
          <select name="sort" defaultValue={sort} className={field}>
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-4">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-forest px-4 py-2.5 font-semibold text-cream hover:bg-deep"
          >
            Apply
          </button>
          {(q || status || sort !== "attention") && (
            <Link href="/admin" className="pb-2.5 text-sm font-semibold text-forest underline underline-offset-4">
              Reset
            </Link>
          )}
        </div>
      </form>

      <p className="text-sm text-muted">
        {plots.length} {plots.length === 1 ? "plot" : "plots"} shown
      </p>

      {plots.length === 0 ? (
        <p className="rounded-2xl border border-line bg-sand p-8 text-center text-muted">
          No plots match. Change the filters or add a new plot.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {plots.map((p) => {
            const cover = p.images[0];
            return (
              <article
                key={p.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-sand"
              >
                <div className="relative aspect-[16/10] bg-mint">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover.url}
                      alt={cover.caption ?? p.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-sm text-muted">
                      No photo yet
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    <StatusBadge status={p.status} />
                    {p.verified && (
                      <span className="rounded-full bg-forest px-2.5 py-0.5 text-xs font-semibold text-cream">
                        Verified
                      </span>
                    )}
                    {p.isDemo && (
                      <span className="rounded-full bg-cream/90 px-2.5 py-0.5 text-xs font-medium text-muted">
                        Demo
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h2 className="line-clamp-2 font-semibold text-ink">{p.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {p.area}, {p.town}, {p.county}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {formatSize(p.sizeAcres)}, {titleLabels[p.titleType]}
                  </p>

                  <dl className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-line bg-cream p-3 text-xs">
                    <div>
                      <dt className="text-muted">Owner gets</dt>
                      <dd className="mt-0.5 font-semibold text-ink">{formatKES(p.ownerPrice)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Our fee</dt>
                      <dd className="mt-0.5 font-semibold text-ink">{formatKES(p.commission)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Buyer sees</dt>
                      <dd className="mt-0.5 font-semibold text-forest">{formatKES(p.publicPrice)}</dd>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs text-muted">
                    {p._count.images} photos, {p._count.bookings} bookings, {p._count.inquiries} inquiries
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-sm font-medium">
                    <Link
                      href={`/admin/properties/${p.slug}/edit`}
                      className="rounded-lg bg-forest px-3.5 py-1.5 font-semibold text-cream hover:bg-deep"
                    >
                      Edit
                    </Link>
                    {p.status !== "PENDING" && (
                      <Link
                        href={`/properties/${p.slug}`}
                        target="_blank"
                        className="rounded-lg border border-forest px-3.5 py-1.5 text-forest hover:bg-mint"
                      >
                        View on site
                      </Link>
                    )}
                    <form action={deletePlot} className="ml-auto">
                      <input type="hidden" name="id" value={p.id} />
                      <ConfirmButton
                        message={`Delete "${p.title}" with all its photos and bookings? This cannot be undone.`}
                        className="rounded-lg border border-[#8B1E1E] px-3.5 py-1.5 text-[#8B1E1E] hover:bg-[#F6E3E3]"
                      >
                        Delete
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}