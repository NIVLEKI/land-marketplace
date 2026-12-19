type GalleryImage = { id: string; url: string; caption: string | null };

export default function Gallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  if (images.length === 0) {
    return (
      <div className="mt-6 grid aspect-[16/9] place-items-center rounded-lg border border-[#D5DED6] bg-[#DDE8D3] text-sm text-[#55584F]">
        Photos will appear here after our visit
      </div>
    );
  }

  const [main, ...rest] = images;

  return (
    <div className="mt-6 space-y-3">
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={main.url}
          alt={main.caption ?? title}
          className="aspect-[16/9] w-full rounded-lg object-cover"
        />
        {main.caption && (
          <figcaption className="mt-1 text-xs text-[#55584F]">{main.caption}</figcaption>
        )}
      </figure>

      {rest.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {rest.map((img) => (
            <figure key={img.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.caption ?? title}
                className="aspect-square w-full rounded object-cover"
              />
              {img.caption && (
                <figcaption className="mt-1 text-xs text-[#55584F]">{img.caption}</figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}