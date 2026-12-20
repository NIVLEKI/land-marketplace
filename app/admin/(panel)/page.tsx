import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deletePlot, setBookingStatus } from "@/lib/admin-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";
import StatusBadge from "@/components/admin/StatusBadge";
import InquiriesCard from "@/components/admin/InquiriesCard";
import PendingListingsCard from "@/components/admin/PendingListingsCard";

export const dynamic = "force-dynamic";

const BOOKING_STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"];

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#E0D9C5] bg-[#FFFCF4] p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;

  const [properties, bookings, photoCount] = await Promise.all([
    prisma.property.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { images: true, bookings: true } } },
    }),
    prisma.visitBooking.findMany({
      orderBy: { visitDate: "asc" },
      include: { property: { select: { title: true } } },
    }),
    prisma.propertyImage.count(),
  ]);

  const stats = [
    { label: "Plots listed", value: properties.length },
    {
      label: "Available now",
      value: properties.filter((p) => p.status === "AVAILABLE").length,
    },
    {
      label: "New visit requests",
      value: bookings.filter((b) => b.status === "REQUESTED").length,
    },
    { label: "Photos uploaded", value: photoCount },
  ];

  const input = "mt-1 w-full rounded-lg border border-[#E0D9C5] bg-white p-2.5";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-[#55584F]">
          Manage plots, photos and visit requests.
        </p>
      </div>

      {ok && (
        <p className="rounded-lg bg-[#1B4D2E] px-4 py-3 text-white">{ok}</p>
      )}
      {error && (
        <p className="rounded-lg bg-[#111111] px-4 py-3 text-[#F7F3E8]">{error}</p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-[#E0D9C5] bg-[#FFFCF4] p-4"
          >
            <p className="text-sm text-[#55584F]">{s.label}</p>
            <p className="mt-1 text-3xl font-bold text-[#1B4D2E]">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card title="Add a photo">
          <form
            action="/api/admin/upload"
            method="post"
            encType="multipart/form-data"
            className="space-y-4"
          >
            <label className="block text-sm font-medium">
              Plot
              <select name="slug" required className={input}>
                <option value="">Choose a plot</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Photo (JPG or PNG, under 4 MB)
              <input name="file" type="file" accept="image/*" required className={input} />
            </label>
            <label className="block text-sm font-medium">
              Caption (optional)
              <input name="caption" type="text" className={input} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input name="illustrative" type="checkbox" />
              Illustrative photo, not the actual plot
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#1B4D2E] px-5 py-2.5 font-semibold text-white hover:bg-[#14391F]"
            >
              Upload photo
            </button>
          </form>
        </Card>

        <Card title={`Visit requests (${bookings.length})`}>
          {bookings.length === 0 ? (
            <p className="text-sm text-[#55584F]">No visit requests yet.</p>
          ) : (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li
                  key={b.id}
                  className="rounded-lg border border-[#E0D9C5] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-semibold">
                        {b.buyerName}, {b.buyerPhone}
                      </p>
                      {b.buyerEmail && (
                        <p className="text-[#55584F]">{b.buyerEmail}</p>
                      )}
                      <p className="mt-1 text-[#55584F]">
                        {b.property.title}, visit on{" "}
                        {b.visitDate.toLocaleDateString("en-GB")}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <form action={setBookingStatus} className="mt-3 flex gap-2">
                    <input type="hidden" name="id" value={b.id} />
                    <select
                      name="status"
                      defaultValue={b.status}
                      className="flex-1 rounded-lg border border-[#E0D9C5] bg-white p-2 text-sm"
                    >
                      {BOOKING_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1B4D2E] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Save
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <PendingListingsCard />
      <InquiriesCard />
      <Card title={`Plots (${properties.length})`}>
        <ul className="divide-y divide-[#E0D9C5]">
          {properties.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="space-y-1 text-sm">
                <p className="font-semibold">{p.title}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} />
                  {p.verified && (
                    <span className="rounded-full bg-[#1B4D2E] px-2.5 py-0.5 text-xs font-semibold text-white">
                      Verified
                    </span>
                  )}
                  {p.isDemo && (
                    <span className="rounded-full bg-[#EDEAE0] px-2.5 py-0.5 text-xs text-[#55584F]">
                      Demo
                    </span>
                  )}
                  <span className="text-[#55584F]">
                    {p._count.images} photos, {p._count.bookings} bookings
                  </span>
                </div>
              </div>
              <div className="flex gap-4 text-sm font-medium">
                <Link
                  href={`/admin/properties/${p.slug}/edit`}
                  className="rounded-lg border border-[#1B4D2E] px-3 py-1.5 text-[#1B4D2E] hover:bg-[#DDE8D3]"
                >
                  Edit
                </Link>
                <form action={deletePlot}>
                  <input type="hidden" name="id" value={p.id} />
                  <ConfirmButton
                    message={`Delete "${p.title}" and all its photos and bookings? This cannot be undone.`}
                    className="rounded-lg border border-[#8B1E1E] px-3 py-1.5 text-[#8B1E1E] hover:bg-[#F6E3E3]"
                  >
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}