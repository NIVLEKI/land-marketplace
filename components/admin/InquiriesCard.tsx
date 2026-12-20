import { prisma } from "@/lib/prisma";

export default async function InquiriesCard() {
  const inquiries = await prisma.inquiry.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { property: { select: { title: true } } },
  });

  return (
    <section className="rounded-xl border border-[#E0D9C5] bg-[#FFFCF4] p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-bold">Inquiries ({inquiries.length})</h2>

      {inquiries.length === 0 ? (
        <p className="text-sm text-[#55584F]">No inquiries yet.</p>
      ) : (
        <ul className="space-y-3">
          {inquiries.map((i) => (
            <li key={i.id} className="rounded-lg border border-[#E0D9C5] bg-white p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {i.name},{" "}
                  <a href={`tel:${i.phone}`} className="text-[#1B4D2E] underline">
                    {i.phone}
                  </a>
                </p>
                <p className="text-xs text-[#55584F]">
                  {i.createdAt.toLocaleDateString("en-GB")}
                </p>
              </div>
              <p className="mt-1 text-[#55584F]">About: {i.property.title}</p>
              <p className="mt-2 whitespace-pre-line text-[#111111]">{i.message}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}