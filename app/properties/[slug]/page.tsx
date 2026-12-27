import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, publicPropertySelect, type PublicProperty } from "@/lib/prisma";
import { formatKES, formatSize, titleLabels } from "@/lib/format";
import { soldCutoff } from "@/lib/sale";
import Gallery from "@/components/Gallery";
import InquiryForm from "@/components/InquiryForm";
import WhatsAppButton from "@/components/WhatsAppButton";
import PropertyCard from "@/components/PropertyCard";

export const dynamic = "force-dynamic";

// Shown at the old address once a sold plot has been taken off the site.
// It says nothing about the plot, its price or who bought it.
function NoLongerAvailable({
  county,
  similar,
}: {
  county: string;
  similar: PublicProperty[];
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-12">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
        This plot is no longer available
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        It has been sold and taken off the market.
        {similar.length > 0 ? ` Here is similar land in ${county}.` : " Browse the land that is available now."}
      </p>

      {similar.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {similar.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}

      <Link
        href={similar.length > 0 ? `/properties?county=${encodeURIComponent(county)}` : "/properties"}
        className="mt-8 inline-block rounded-xl bg-forest px-6 py-3 font-semibold text-cream hover:bg-deep"
      >
        {similar.length > 0 ? `More land in ${county}` : "Browse land"}
      </Link>
    </div>
  );
}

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

  const sold = property.status === "SOLD";

  // A sold plot stays visible, with the red SOLD stamp, only for a short time
  if (sold) {
    const cutoff = await soldCutoff();
    if (!property.soldAt || property.soldAt < cutoff) {
      const similar = await prisma.property.findMany({
        where: { status: "AVAILABLE", county: property.county },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: publicPropertySelect,
      });
      return <NoLongerAvailable county={property.county} similar={similar} />;
    }
  }

  const underOffer = property.status === "UNDER_OFFER";
  const bookHref = `/properties/${property.slug}/book`;

  const facts = [
    { label: "Size", value: formatSize(property.sizeAcres) },
    { label: "Title", value: titleLabels[property.titleType] },
    { label: "Area", value: property.area },
    { label: "Status", value: sold ? "Sold" : underOffer ? "Under offer" : "Available" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-8 lg:pb-16">
      <Link href="/properties" className="text-sm font-semibold text-forest underline underline-offset-4">
        Back to all land
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {sold && (
              <span className="rounded-full bg-[#C62828] px-3 py-1 text-xs font-bold text-white">
                SOLD
              </span>
            )}
            {!sold && property.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-cream">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Visited and verified
              </span>
            )}
            {underOffer && (
              <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-cream">
                Under offer
              </span>
            )}
            {property.isDemo && (
              <span className="rounded-full border border-line bg-sand px-3 py-1 text-xs text-muted">
                Demo listing. This plot is fictional test data.
              </span>
            )}
          </div>

          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold leading-tight md:text-4xl">
            {property.title}
          </h1>
          <p className="mt-2 text-muted">
            {property.area}, {property.town}, {property.county} County
          </p>

          <div className="relative">
            <Gallery images={property.images} title={property.title} />
            {sold && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-lg bg-ink/25">
                <span className="-rotate-12 rounded-md border-[6px] border-[#C62828] bg-cream/90 px-10 py-2 font-[family-name:var(--font-display)] text-6xl font-extrabold tracking-widest text-[#C62828] sm:text-7xl">
                  SOLD
                </span>
              </div>
            )}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-xl border border-line bg-sand p-4">
                <dt className="text-sm text-muted">{f.label}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-8 rounded-2xl border border-line border-l-4 border-l-forest bg-sand p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              What we found on the ground
            </h2>
            {property.verified ? (
              <>
                <p className="mt-1 text-sm font-semibold text-forest">
                  Visited and verified
                  {property.verifiedAt
                    ? ` on ${property.verifiedAt.toLocaleDateString("en-GB")}`
                    : ""}
                </p>
                <p className="mt-3 max-w-prose leading-relaxed text-ink">
                  {property.visitReport}
                </p>
              </>
            ) : (
              <p className="mt-3 max-w-prose text-muted">
                We have not visited this plot yet. Book a visit and we will go with you.
              </p>
            )}
          </section>

          <section className="mt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              About this plot
            </h2>
            <p className="mt-3 max-w-prose leading-relaxed text-ink">
              {property.description}
            </p>
            {!sold && (
              <>
                <p className="mt-3 max-w-prose text-sm text-muted">
                  The exact location and the owner&apos;s details are shared once your visit is confirmed.
                </p>
                <InquiryForm slug={property.slug} title={property.title} />
                <WhatsAppButton
                  className="mt-4 lg:hidden"
                  message={`Hello, I am interested in the plot: ${property.title} (${property.area}).`}
                />
              </>
            )}
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-line bg-sand p-6">
            {sold ? (
              <>
                <p className="text-3xl font-bold text-[#C62828]">Sold</p>
                <p className="mt-3 text-sm text-ink">This plot has been sold.</p>
                <Link
                  href={`/properties?county=${encodeURIComponent(property.county)}`}
                  className="mt-5 block rounded-xl bg-forest px-4 py-3 text-center font-semibold text-cream hover:bg-deep"
                >
                  More land in {property.county}
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">Price</p>
                <p className="mt-1 text-3xl font-bold text-forest">
                  {formatKES(property.publicPrice)}
                </p>
                <Link
                  href={bookHref}
                  className="mt-5 block rounded-xl bg-forest px-4 py-3 text-center font-semibold text-cream hover:bg-deep"
                >
                  Book a visit
                </Link>
                <p className="mt-3 text-sm text-muted">
                  We will call you to confirm the date and time.
                </p>
                <WhatsAppButton
                  className="mt-4"
                  message={`Hello, I am interested in the plot: ${property.title} (${property.area}).`}
                />
              </>
            )}
          </div>
        </aside>
      </div>

      {!sold ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 bg-ink px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div>
            <p className="text-xs text-[#cfc9b6]">Price</p>
            <p className="text-lg font-bold text-cream">{formatKES(property.publicPrice)}</p>
          </div>
          <Link href={bookHref} className="rounded-xl bg-forest px-6 py-3 font-semibold text-cream">
            Book a visit
          </Link>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-[#C62828] bg-cream p-5 text-center lg:hidden">
          <p className="text-xl font-bold text-[#C62828]">This plot has been sold</p>
          <Link
            href={`/properties?county=${encodeURIComponent(property.county)}`}
            className="mt-3 inline-block rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream"
          >
            More land in {property.county}
          </Link>
        </div>
      )}
    </div>
  );
}