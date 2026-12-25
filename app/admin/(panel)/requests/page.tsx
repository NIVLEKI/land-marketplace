import Link from "next/link";
import { redirect } from "next/navigation";
import type { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import ConfirmButton from "@/components/admin/ConfirmButton";
import StatusBadge from "@/components/admin/StatusBadge";
import { formatKES } from "@/lib/format";

export const dynamic = "force-dynamic";

const BOOKING_STATUSES: BookingStatus[] = [
  "REQUESTED",
  "QUOTED",
  "PAID", 
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED"
];
export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;

  async function updateStatus(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const id = String(form.get("id") ?? "");
    const status = String(form.get("status") ?? "") as BookingStatus;
    if (!BOOKING_STATUSES.includes(status)) {
      redirect(`/admin/requests?error=${encodeURIComponent("Invalid status")}`);
    }
    await prisma.visitBooking.update({ where: { id }, data: { status } });
    redirect(`/admin/requests?ok=${encodeURIComponent("Booking updated")}`);
  }

  async function removeInquiry(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const id = String(form.get("id") ?? "");
    await prisma.inquiry.delete({ where: { id } });
    redirect(`/admin/requests?ok=${encodeURIComponent("Inquiry deleted")}`);
  }

  const [bookings, inquiries] = await Promise.all([
    prisma.visitBooking.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        property: { select: { title: true, slug: true } },
        quotes: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.inquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { property: { select: { title: true, slug: true } } },
    }),
  ]);

  return (
    <div className="space-y-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">Requests</h1>

      {ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{ok}</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      <section>
        <h2 className="text-xl font-bold">Visit bookings ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-line bg-sand p-6 text-muted">
            No visit bookings yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {bookings.map((b) => (
              <li key={b.id} className="rounded-2xl border border-line bg-sand p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="text-sm">
                    <p className="font-semibold text-ink">
                      {b.buyerName},{" "}
                      <a href={`tel:${b.buyerPhone}`} className="text-forest underline">
                        {b.buyerPhone}
                      </a>
                    </p>
                    {b.buyerEmail && <p className="text-muted">{b.buyerEmail}</p>}
                    <p className="text-xs text-muted">
                      {b.userId ? "Registered member" : "No account (older request)"}
                    </p>
                                        <p className="mt-1 text-muted">
                      <Link
                        href={`/admin/properties/${b.property.slug}/edit`}
                        className="text-forest underline"
                      >
                        {b.property.title}
                      </Link>
                      , visit on {b.visitDate.toLocaleDateString("en-GB")}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Requested on {b.createdAt.toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p className="text-muted">
                    {b.quotes[0]
                      ? `Last quote: buyer pays ${formatKES(b.quotes[0].buyerTotal)}`
                      : "No quote yet"}
                  </p>
                  <Link
                    href={`/admin/quotes/new?booking=${b.id}`}
                    className="rounded-lg border border-forest px-3 py-1.5 font-semibold text-forest hover:bg-mint"
                  >
                    {b.quotes[0] ? "New quote" : "Create quote"}
                  </Link>
                </div>
                <form action={updateStatus} className="mt-3 flex gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <select
                    name="status"
                    defaultValue={b.status}
                    className="flex-1 rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink"
                  >
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream hover:bg-deep"
                  >
                    Save
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Inquiries ({inquiries.length})</h2>
        {inquiries.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-line bg-sand p-6 text-muted">
            No inquiries yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {inquiries.map((i) => (
              <li key={i.id} className="rounded-2xl border border-line bg-sand p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">
                      {i.name},{" "}
                      <a href={`tel:${i.phone}`} className="text-forest underline">
                        {i.phone}
                      </a>
                    </p>
                    <p className="mt-1 text-muted">
                      {i.property ? (
                        <>
                          About{" "}
                          <Link
                            href={`/admin/properties/${i.property.slug}/edit`}
                            className="text-forest underline"
                          >
                            {i.property.title}
                          </Link>
                        </>
                      ) : (
                        "General inquiry"
                      )}
                      , sent on {i.createdAt.toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <form action={removeInquiry}>
                    <input type="hidden" name="id" value={i.id} />
                    <ConfirmButton
                      message="Delete this inquiry?"
                      className="rounded-lg border border-[#8B1E1E] px-3 py-1 text-xs font-medium text-[#8B1E1E] hover:bg-[#F6E3E3]"
                    >
                      Delete
                    </ConfirmButton>
                  </form>
                </div>
                <p className="mt-3 whitespace-pre-line text-ink">{i.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}