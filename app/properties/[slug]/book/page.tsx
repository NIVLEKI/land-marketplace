import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const { slug } = await params;
  const { sent, error } = await searchParams;

  const property = await prisma.property.findUnique({
    where: { slug },
    select: { title: true, area: true, status: true },
  });

  if (!property || property.status === "PENDING" || property.status === "SOLD") {
    notFound();
  }

  const today = new Date().toISOString().slice(0, 10);
  const inputClass = "mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-3";

  if (sent) {
    return (
      <div className="mx-auto max-w-xl px-4 pb-16 pt-12">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
          Request received
        </h1>
        <p className="mt-4">
          Thank you. We have received your visit request for{" "}
          <strong>{property.title}</strong>. Our team will call you to confirm
          the date and time.
        </p>
        <Link href={`/properties/${slug}`} className="mt-6 inline-block text-[#1B4D2E] underline">
          Back to the plot
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-10">
      <Link href={`/properties/${slug}`} className="text-sm text-[#1B4D2E] underline">
        Back to the plot
      </Link>

      <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold">
        Book a visit
      </h1>
      <p className="mt-2 text-[#55584F]">
        {property.title}, {property.area}
      </p>

      {error && (
        <p className="mt-4 rounded bg-[#111111] px-4 py-3 text-[#F7F3E8]">{error}</p>
      )}

      <form
        action="/api/bookings"
        method="post"
        className="mt-6 space-y-4 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5"
      >
        <input type="hidden" name="slug" value={slug} />

        <label className="block text-sm font-medium">
          Full name
          <input name="name" type="text" required className={inputClass} />
        </label>

        <label className="block text-sm font-medium">
          Phone number (for confirmation)
          <input name="phone" type="tel" required placeholder="0712 345 678" className={inputClass} />
        </label>

        <label className="block text-sm font-medium">
          Email (optional)
          <input name="email" type="email" className={inputClass} />
        </label>

        <label className="block text-sm font-medium">
          Preferred visit date
          <input name="visitDate" type="date" min={today} required className={inputClass} />
        </label>

        <label className="flex items-start gap-3 text-sm">
          <input name="terms" type="checkbox" required className="mt-1" />
          <span>
            I understand this site introduced me to this plot, and I agree to
            visit it through the site before arranging anything with the owner.
          </span>
        </label>

        <button
          type="submit"
          className="w-full rounded bg-[#1B4D2E] px-5 py-3 font-semibold text-white hover:bg-[#14391F]"
        >
          Request visit
        </button>
      </form>

      <p className="mt-4 text-sm text-[#55584F]">
        The exact location and the owner's details are shared only after we
        confirm your visit.
      </p>
    </div>
  );
}