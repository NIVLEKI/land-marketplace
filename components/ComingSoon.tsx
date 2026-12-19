import { COMING_SOON, FEEDBACK_EMAIL } from "@/lib/features";

export default function ComingSoon() {
  const subject = encodeURIComponent("Feedback on the land marketplace");
  const body = encodeURIComponent(
    "Which of these matters most to you, and what would you change?\n\n"
  );

  return (
    <section className="mx-auto max-w-6xl px-4 pt-16">
      <div className="rounded-2xl bg-[#14391F] p-8 text-white md:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#8FD19E]">
          Coming soon
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold md:text-3xl">
          What we are building next
        </h2>
        <p className="mt-2 max-w-2xl text-[#D5E3D8]">
          These features are planned, not live yet. Tell us which ones you want first.
        </p>

        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COMING_SOON.map((item) => (
            <li key={item.title} className="rounded-xl bg-white/5 p-5 ring-1 ring-white/10">
              <p className="font-semibold">{item.title}</p>
              <p className="mt-1 text-sm text-[#D5E3D8]">{item.note}</p>
              <span className="mt-3 inline-block rounded-full bg-[#F3E7C2] px-2.5 py-0.5 text-xs font-semibold text-[#5C4A12]">
                Coming soon
              </span>
            </li>
          ))}
        </ul>

        <a
          href={`mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`}
          className="mt-8 inline-block rounded-lg bg-[#F7F3E8] px-5 py-3 font-semibold text-[#111111] hover:bg-white"
        >
          Tell us what you would like first
        </a>
      </div>
    </section>
  );
}