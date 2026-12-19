import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;

  const properties = await prisma.property.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      slug: true,
      title: true,
      _count: { select: { images: true, bookings: true } },
    },
  });

  const inputClass =
    "mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2";

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
        Admin
      </h1>

      {ok && (
        <p className="mt-4 rounded bg-[#1B4D2E] px-4 py-3 text-white">{ok}</p>
      )}
      {error && (
        <p className="mt-4 rounded bg-[#111111] px-4 py-3 text-[#F7F3E8]">
          {error}
        </p>
      )}

      <form
        action="/api/admin/upload"
        method="post"
        encType="multipart/form-data"
        className="mt-6 space-y-4 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5"
      >
        <h2 className="font-semibold">Add a photo to a plot</h2>

        <label className="block text-sm font-medium">
          Admin password
          <input name="password" type="password" required className={inputClass} />
        </label>

        <label className="block text-sm font-medium">
          Plot
          <select name="slug" required className={inputClass}>
            <option value="">Choose a plot</option>
            {properties.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium">
          Photo (JPG or PNG, under 4 MB)
          <input name="file" type="file" accept="image/*" required className={inputClass} />
        </label>

        <label className="block text-sm font-medium">
          Caption (optional)
          <input name="caption" type="text" className={inputClass} />
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input name="illustrative" type="checkbox" />
          This is an illustrative photo, not the actual plot
        </label>

        <button
          type="submit"
          className="rounded bg-[#1B4D2E] px-5 py-2.5 font-semibold text-white hover:bg-[#14391F]"
        >
          Upload photo
        </button>
      </form>

      <h2 className="mt-10 font-semibold">Plots</h2>
      <ul className="mt-3 divide-y divide-[#E0D9C5] rounded-lg border border-[#E0D9C5] bg-[#FFFCF4]">
        {properties.map((p) => (
          <li key={p.slug} className="flex justify-between gap-4 p-4 text-sm">
            <span className="font-medium">{p.title}</span>
            <span className="text-[#55584F]">
              {p._count.images} photos, {p._count.bookings} bookings
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}