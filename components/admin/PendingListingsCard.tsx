import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatKES, formatSize, titleLabels } from "@/lib/format";

export default async function PendingListingsCard() {
  const pending = await prisma.property.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    include: { owner: true },
  });

  return (
    <section className="rounded-xl border border-[#E0D9C5] bg-[#FFFCF4] p-5 shadow-sm">
      <h2 className="mb-1 text-lg font-bold">Seller requests ({pending.length})</h2>
      <p className="mb-4 text-sm text-[#55584F]">
        Land sent in by owners. Call them, visit the plot, then open the plot to
        set your commission and the map position, and change its status to
        AVAILABLE to publish it.
      </p>

      {pending.length === 0 ? (
        <p className="text-sm text-[#55584F]">No seller requests waiting.</p>
      ) : (
        <ul className="space-y-3">
          {pending.map((p) => (
            <li key={p.id} className="rounded-lg border border-[#E0D9C5] bg-white p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{p.title}</p>
                  <p className="mt-1 text-[#55584F]">
                    {formatSize(p.sizeAcres)}, {titleLabels[p.titleType]}, asking{" "}
                    {formatKES(p.ownerPrice)}
                  </p>
                  {p.owner && (
                    <p className="mt-2">
                      Seller: <strong>{p.owner.name}</strong>,{" "}
                      {p.owner.phone && (
                        <a href={`tel:${p.owner.phone}`} className="text-[#1B4D2E] underline">
                          {p.owner.phone}
                        </a>
                      )}
                      {p.owner.email && (
                        <>
                          , <span className="text-[#55584F]">{p.owner.email}</span>
                        </>
                      )}
                    </p>
                  )}
                  {p.description && (
                    <p className="mt-2 whitespace-pre-line text-[#55584F]">{p.description}</p>
                  )}
                  <p className="mt-2 text-xs text-[#55584F]">
                    Sent on {p.createdAt.toLocaleDateString("en-GB")}
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Link
                    href={`/admin/properties/${p.slug}/edit`}
                    className="rounded-lg border border-[#1B4D2E] px-3 py-1.5 text-center text-sm font-medium text-[#1B4D2E] hover:bg-[#DDE8D3]"
                  >
                    Review and publish
                  </Link>
                  <Link
                    href={`/admin/quotes/new?plot=${p.slug}`}
                    className="rounded-lg bg-[#1B4D2E] px-3 py-1.5 text-center text-sm font-medium text-white"
                  >
                    Create quote
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}