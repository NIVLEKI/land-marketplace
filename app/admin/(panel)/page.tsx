import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deletePlot, setBookingStatus } from "@/lib/admin-actions";
import ConfirmButton from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";

const STATUSES = ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED"];

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;

  const [properties, bookings] = await Promise.all([
    prisma.property.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { images: true, bookings: true } } },
    }),
    prisma.visitBooking.findMany({
      orderBy: { visitDate: "asc" },
      include: { property: { select: { title: true } } },
    }),
  ]);

  const input = "mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2";

  return (
    <div className="space-y-12">
      {ok && (
        <p className="rounded bg-[#1B4D2E] px-4 py-3 text-white">{ok}</p>
      )}
      {error && (
        <p className="rounded bg-[#111111] px-4 py-3 text-[#F7F3E8]">{error}</p>
      )}

      <section>
        <h2 className="text-xl font-bold">Add a photo</h2>
        <form
          action="/api/admin/upload"
          method="post"
          encType="multipart/form-data"
          className="mt-4 grid gap-4 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5 md:grid-cols-2"
        >
          <label className="block text-sm font-medium">
            Plot
            <select name="slug" required className={input}>
              <option value="">Choose a plot</option>
              {properties.map((p) => (
                <option key={p.id} value={p.slug}>{p.title}</option>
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
          <label className="flex items-center gap-2 self-end text-sm">
            <input name="illustrative" type="checkbox" />
            Illustrative photo, not the actual plot
          </label>
          <button
            type="submit"
            className="rounded bg-[#1B4D2E] px-5 py-2.5 font-semibold text-white hover:bg-[#14391F] md:col-span-2"
          >
            Upload photo
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-bold">Visit requests ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <p className="mt-4 text-[#55584F]">No visit requests yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#E0D9C5] rounded-lg border border-[#E0D9C5] bg-[#FFFCF4]">
            {bookings.map((b) => (
              <li key={b.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                <div className="text-sm">
                  <p className="font-semibold">{b.buyerName}, {b.buyerPhone}</p>
                  {b.buyerEmail && <p className="text-[#55584F]">{b.buyerEmail}</p>}
                  <p className="text-[#55584F]">
                    {b.property.title}, visit on {b.visitDate.toLocaleDateString("en-GB")}
                  </p>
                </div>
                <form action={setBookingStatus} className="flex gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <select name="status" defaultValue={b.status} className="rounded border border-[#E0D9C5] bg-white p-2 text-sm">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button type="submit" className="rounded bg-[#1B4D2E] px-3 py-2 text-sm font-semibold text-white">
                    Save
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Plots ({properties.length})</h2>
        <ul className="mt-4 divide-y divide-[#E0D9C5] rounded-lg border border-[#E0D9C5] bg-[#FFFCF4]">
          {properties.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 p-4 md:flex-row md:items-center md:justify-between">
              <div className="text-sm">
                <p className="font-semibold">{p.title}</p>
                <p className="text-[#55584F]">
                  {p.status}, {p._count.images} photos, {p._count.bookings} bookings{p.verified ? ", verified" : ""}
                </p>
              </div>
              <div className="flex gap-4 text-sm">
                <Link href={`/admin/properties/${p.slug}/edit`} className="underline">Edit</Link>
                <form action={deletePlot}>
                  <input type="hidden" name="id" value={p.id} />
                  <ConfirmButton
                    message={`Delete "${p.title}" and all its photos and bookings? This cannot be undone.`}
                    className="text-[#8B1E1E] underline"
                  >
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}