import PlotForm from "@/components/admin/PlotForm";

export const dynamic = "force-dynamic";

export default async function NewPlotPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <PlotForm back="/admin/properties/new" error={error} />;
}