import Link from "next/link";
import type { PublicProperty } from "@/lib/prisma";
import { formatKES, formatSize, titleLabels } from "@/lib/format";

// Shown when a listing has no photo yet: soft contour lines, like a survey map.
function ContourPlaceholder() {
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="400" height="300" fill="#DDE8D3" />
      {[20, 42, 66, 92, 120, 150].map((r, i) => (
        <ellipse
          key={r}
          cx={170 + i * 6}
          cy={160}
          rx={r * 1.9}
          ry={r}
          fill="none"
          stroke="#1B4D2E"
          strokeOpacity={0.5 - i * 0.06}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export default function PropertyCard({ property }: { property: PublicProperty }) {
  const photo = property.images[0];
  const photoCount = property.images.length;
  const sold = property.status === "SOLD";
  const underOffer = property.status === "UNDER_OFFER";

  return (
    <Link
      href={`/properties/${property.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-sand transition-colors hover:border-forest"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mint">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt={photo.caption ?? property.title}
            className={`h-full w-full object-cover ${sold ? "grayscale-[40%]" : ""}`}
          />
        ) : (
          <ContourPlaceholder />
        )}

        {/* The bold red stamp across a plot that was just sold */}
        {sold && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/25">
            <span className="-rotate-12 rounded-md border-4 border-[#C62828] bg-cream/90 px-6 py-1 font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-widest text-[#C62828] sm:text-5xl">
              SOLD
            </span>
          </div>
        )}

        {!sold && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {property.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-1 text-xs font-semibold text-cream">
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Visited and verified
              </span>
            )}
            {underOffer && (
              <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-cream">
                Under offer
              </span>
            )}
          </div>
        )}

        {!sold && photoCount > 1 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-ink/75 px-2.5 py-1 text-xs font-medium text-cream">
            {photoCount} photos
          </span>
        )}
        {property.isDemo && (
          <span className="absolute bottom-3 right-3 rounded-full bg-cream/90 px-2.5 py-1 text-xs font-medium text-muted">
            Demo listing
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-ink group-hover:text-forest">
          {property.title}
        </h3>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M8 14.5s4.5-4.1 4.5-7.6A4.5 4.5 0 003.5 6.9C3.5 10.4 8 14.5 8 14.5z" />
            <circle cx="8" cy="6.8" r="1.6" />
          </svg>
          {property.area}, {property.town}, {property.county}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full border border-line bg-cream px-2.5 py-1 text-xs font-medium text-ink">
            {formatSize(property.sizeAcres)}
          </span>
          <span className="rounded-full border border-line bg-cream px-2.5 py-1 text-xs font-medium text-ink">
            {titleLabels[property.titleType]}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          {sold ? (
            <p className="text-xl font-bold text-[#C62828]">Sold</p>
          ) : (
            <>
              <p className="text-xl font-bold text-forest">{formatKES(property.publicPrice)}</p>
              <span className="text-sm font-semibold text-forest underline-offset-4 group-hover:underline">
                View plot
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}