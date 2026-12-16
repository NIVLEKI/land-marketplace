import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, publicPropertySelect } from "@/lib/prisma";
import { formatKES, formatSize, titleLabels } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const property = await prisma.property.findUnique({
    where: { slug },
    select: publicPropertySelect,
  });

  if (!property || property.status === "PENDING") notFound();

  const underOffer = property.status === "UNDER_OFFER";
  const sold = property.status === "SOLD";
  const bookHref = `/properties/${property.slug}/book`; // built in the next step

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-8">
      <Link href="/properties" className="text-sm text-[#1B4D2E] underline">
        Back to all land
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {property.isDemo && (
            <p className="mb-3 inline-block rounded bg-[#FFFCF4] px-2 py-1 text-xs text-[#55584F]">
              Demo listing. This plot is fictional test data.
            </p>
          )}
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight">
            {property.title}
          </h1>
          <p className="mt-2 text-[#55584F]">
            {property.area}, {property.town}, {property.county} County
          </p>

          <div className="mt-6 grid aspect-[16/9] place-items-center rounded-lg border border-[#E0D9C5] bg-[#DDE8D3] text-sm text-[#55584F]">
            {property.images.length > 0 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={property.images[0].url}
                alt={property.images[0].caption ?? property.title}
                className="h-full w-full rounded-lg object-cover"
              />
            ) : (
              "Photos and drone video appear here"
            )}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5 md:grid-cols-4">
            <div>
              <dt className="text-sm text-[#55584F]">Size</dt>
              <dd className="font-semibold">{formatSize(property.sizeAcres)}</dd>
            </div>
            <div>
              <dt className="text-sm text-[#55584F]">Title</dt>
              <dd className="font-semibold">{titleLabels[property.titleType]}</dd>
            </div>
            <div>
              <dt className="text-sm text-[#55584F]">Area</dt>
              <dd className="font-semibold">{property.area}</dd>
            </div>
            <div>
              <dt className="text-sm text-[#55584F]">Status</dt>
              <dd className="font-semibold">
                {sold ? "Sold" : underOffer ? "Under offer" : "Available"}
              </dd>
            </div>
          </dl>

          <section className="mt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              What we found on the ground
            </h2>
            {property.verified ? (
              <>
                <p className="mt-1 text-sm text-[#2F7D4A]">
                  Visited and verified
                  {property.verifiedAt
                    ? ` on ${property.verifiedAt.toLocaleDateString("en-GB")}`
                    : ""}
                </p>
                <p className="mt-3 max-w-prose">{property.visitReport}</p>
              </>
            ) : (
              <p className="mt-3 max-w-prose text-[#55584F]">
                We have not visited this plot yet. Book a visit and we will go
                with you.
              </p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              About this plot
            </h2>
            <p className="mt-3 max-w-prose">{property.description}</p>
            <p className="mt-3 max-w-prose text-sm text-[#55584F]">
              The exact location and the owner&apos;s details are shared once
              your visit is confirmed.
            </p>
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-6 rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] p-5">
            <p className="text-sm text-[#55584F]">Price</p>
            <p className="text-3xl font-bold text-[#1B4D2E]">
              {formatKES(property.publicPrice)}
            </p>
            {sold ? (
              <p className="mt-4 text-sm">This plot has been sold.</p>
            ) : (
              <Link
                href={bookHref}
                className="mt-4 block rounded bg-[#1B4D2E] px-4 py-3 text-center font-semibold text-white hover:bg-[#14391F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D2E]"
              >
                Book a visit
              </Link>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile bar */}
      {!sold && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 border-t border-[#E0D9C5] bg-[#FFFCF4] px-4 py-3 lg:hidden">
          <p className="text-lg font-bold text-[#1B4D2E]">
            {formatKES(property.publicPrice)}
          </p>
          <Link
            href={bookHref}
            className="rounded bg-[#1B4D2E] px-5 py-2.5 font-semibold text-white"
          >
            Book a visit
          </Link>
        </div>
      )}
    </div>
  );
}
