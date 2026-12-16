import Link from "next/link";
import type { PublicProperty } from "@/lib/prisma";
import { formatKES, formatSize, titleLabels } from "@/lib/format";

// Shown when a listing has no photo yet: soft contour lines, like a survey map.
function ContourPlaceholder() {
  return (
    <svg
      viewBox="0 0 400 240"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="400" height="240" fill="#DDE8D3" />
      {[18, 38, 60, 84, 110, 138].map((r, i) => (
        <ellipse
          key={r}
          cx={150 + i * 6}
          cy={130}
          rx={r * 1.9}
          ry={r}
          fill="none"
          stroke="#2F7D4A"
          strokeOpacity={0.45 - i * 0.05}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export default function PropertyCard({ property }: { property: PublicProperty }) {
  const photo = property.images[0];
  const underOffer = property.status === "UNDER_OFFER";

  return (
    <Link
      href={`/properties/${property.slug}`}
      className="group block overflow-hidden rounded-lg border border-[#E0D9C5] bg-[#FFFCF4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D2E]"
    >
      <div className="relative aspect-[5/3] bg-[#DDE8D3]">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt={photo.caption ?? property.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <ContourPlaceholder />
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          {property.verified && (
            <span className="rounded bg-[#1B4D2E] px-2 py-1 text-xs font-semibold text-white">
              Visited and verified
            </span>
          )}
          {underOffer && (
            <span className="rounded bg-[#111111] px-2 py-1 text-xs font-semibold text-[#F7F3E8]">
              Under offer
            </span>
          )}
        </div>
        {property.isDemo && (
          <span className="absolute bottom-3 right-3 rounded bg-[#FFFCF4]/90 px-2 py-1 text-xs text-[#55584F]">
            Demo listing
          </span>
        )}
      </div>

      <div className="space-y-2 p-4">
        <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug group-hover:text-[#2F7D4A]">
          {property.title}
        </h3>
        <p className="text-sm text-[#55584F]">
          {property.area}, {property.town} | {formatSize(property.sizeAcres)} |{" "}
          {titleLabels[property.titleType]}
        </p>
        <p className="pt-1 text-xl font-bold text-[#1B4D2E]">
          {formatKES(property.publicPrice)}
        </p>
      </div>
    </Link>
  );
}
