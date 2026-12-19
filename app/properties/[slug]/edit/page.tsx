import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PlotForm from "@/components/admin/PlotForm";

export const dynamic = "force-dynamic";

export default async function EditPlotPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { slug } = await params;
  const { error } = await searchParams;

  const property = await prisma.property.findUnique({ where: { slug } });
  if (!property) notFound();

  return (
    <PlotForm
      plot={property}
      back={`/admin/properties/${slug}/edit`}
      error={error}
    />
  );
}