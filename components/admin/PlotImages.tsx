import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { supabaseAdmin, PHOTO_BUCKET } from "@/lib/supabase";
import ConfirmButton from "@/components/admin/ConfirmButton";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export default async function PlotImages({
  plotId,
  slug,
}: {
  plotId: string;
  slug: string;
}) {
  const images = await prisma.propertyImage.findMany({
    where: { propertyId: plotId },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  const here = `/admin/properties/${slug}/edit`;

  async function removeImage(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");

    const id = String(form.get("id") ?? "");
    const image = await prisma.propertyImage.findUnique({ where: { id } });
    if (!image || image.propertyId !== plotId) {
      redirect(`${here}?error=${encodeURIComponent("Photo not found")}`);
    }

    // Delete the file from storage first (best effort), then the database row
    const marker = `/${PHOTO_BUCKET}/`;
    const at = image.url.indexOf(marker);
    if (at !== -1) {
      await supabaseAdmin.storage
        .from(PHOTO_BUCKET)
        .remove([image.url.slice(at + marker.length)]);
    }
    await prisma.propertyImage.delete({ where: { id } });

    redirect(`${here}?ok=${encodeURIComponent("Photo removed")}`);
  }

  async function makeCover(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");

    const id = String(form.get("id") ?? "");
    const image = await prisma.propertyImage.findUnique({ where: { id } });
    if (!image || image.propertyId !== plotId) {
      redirect(`${here}?error=${encodeURIComponent("Photo not found")}`);
    }

    const first = await prisma.propertyImage.findFirst({
      where: { propertyId: plotId },
      orderBy: { sortOrder: "asc" },
    });
    await prisma.propertyImage.update({
      where: { id },
      data: { sortOrder: (first?.sortOrder ?? 0) - 1 },
    });

    redirect(`${here}?ok=${encodeURIComponent("Cover photo changed")}`);
  }

  return (
    <section className="rounded-2xl border border-line bg-sand p-5 md:p-6">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
        Photos ({images.length})
      </h2>
      <p className="mt-1 text-sm text-muted">
        The cover photo is the first one buyers see. Add as many photos as the
        plot needs.
      </p>

      {images.length === 0 ? (
        <p className="mt-4 rounded-xl border border-line bg-cream p-5 text-sm text-muted">
          No photos yet. Upload the first one below.
        </p>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, index) => (
            <li
              key={img.id}
              className="overflow-hidden rounded-xl border border-line bg-cream"
            >
              <div className="relative aspect-[4/3] bg-mint">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.caption ?? "Plot photo"}
                  className="h-full w-full object-cover"
                />
                {index === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-forest px-2.5 py-0.5 text-xs font-semibold text-cream">
                    Cover photo
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="min-h-[1.25rem] text-xs text-muted">
                  {img.caption ?? "No caption"}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {index !== 0 && (
                    <form action={makeCover}>
                      <input type="hidden" name="id" value={img.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-forest px-3 py-1.5 text-xs font-semibold text-forest hover:bg-mint"
                      >
                        Make cover
                      </button>
                    </form>
                  )}
                  <form action={removeImage} className="ml-auto">
                    <input type="hidden" name="id" value={img.id} />
                    <ConfirmButton
                      message="Remove this photo from the plot? This cannot be undone."
                      className="rounded-lg border border-[#8B1E1E] px-3 py-1.5 text-xs font-semibold text-[#8B1E1E] hover:bg-[#F6E3E3]"
                    >
                      Remove
                    </ConfirmButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        action="/api/admin/upload"
        method="post"
        encType="multipart/form-data"
        className="mt-6 grid gap-4 rounded-xl border border-line bg-cream p-4 sm:grid-cols-2"
      >
        <input type="hidden" name="slug" value={slug} />
        <h3 className="font-semibold text-ink sm:col-span-2">Add a photo</h3>
        <label className="block text-sm font-semibold text-ink">
          Photo (JPG or PNG, under 4 MB)
          <input name="file" type="file" accept="image/*" required className={field} />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Caption (optional)
          <input name="caption" type="text" className={field} />
        </label>
        <label className="flex items-center gap-2 text-sm text-ink sm:col-span-2">
          <input name="illustrative" type="checkbox" />
          Illustrative photo, not the actual plot
        </label>
        <button
          type="submit"
          className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep sm:col-span-2"
        >
          Upload photo
        </button>
      </form>
    </section>
  );
}