import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PlotForm from "@/components/admin/PlotForm";
import PlotImages from "@/components/admin/PlotImages";

export const dynamic = "force-dynamic";

export default async function EditPlotPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { slug } = await params;
  const { error, ok } = await searchParams;

  const property = await prisma.property.findUnique({ where: { slug } });
  if (!property) notFound();

  // A sold plot is closed for good. Editing it again could put it back on the market by mistake.
  if (property.status === "SOLD") {
    return (
      <div className="space-y-6">
        <Link href="/admin" className="text-sm font-semibold text-forest underline underline-offset-4">
          Back to plots
        </Link>
        <div className="rounded-2xl border border-line bg-sand p-6">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            This plot has been sold
          </h1>
          <p className="mt-2 text-ink">
            {property.title} was sold
            {property.soldAt ? ` on ${property.soldAt.toLocaleDateString("en-GB")}` : ""}. It is locked and can
            no longer be edited. When a new owner lists it again, add it as a new plot.
          </p>
          <p className="mt-2 text-sm text-muted">The only thing you can do with it is delete it, from the plots page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <Link href="/admin" className="text-sm font-semibold text-forest underline underline-offset-4">
        Back to plots
      </Link>

      {ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{ok}</p>}

      <PlotImages plotId={property.id} slug={property.slug} />

      <PlotForm
        plot={property}
        back={`/admin/properties/${slug}/edit`}
        error={error}
      />
    </div>
  );
}