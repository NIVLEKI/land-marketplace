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