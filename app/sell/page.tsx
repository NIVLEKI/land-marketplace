import type { Metadata } from "next";
import SellForm from "@/components/SellForm";
import { SITE_NAME } from "@/lib/format";

export const metadata: Metadata = {
  title: `Sell your land | ${SITE_NAME}`,
  description:
    "List your land with us. We visit the plot, agree your price and introduce you to serious buyers.",
};

const steps = [
  "You send your land details.",
  "We call you and visit the plot.",
  "We agree the price you will receive.",
  "We list the plot and take buyers to see it.",
];

export default function SellPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
        Sell your land
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Tell us about your land. Our team will contact you, visit the plot and
        agree the price with you before anything is listed.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <SellForm />

        <aside className="self-start rounded-2xl border border-line p-5">
          <h2 className="font-semibold text-ink">What happens next</h2>
          <ol className="mt-4 space-y-4 text-sm text-muted">
            {steps.map((text, i) => (
              <li key={text} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">
                  {i + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
            We explain our fee when we call you. Nothing is listed until you
            agree the price.
          </p>
        </aside>
      </div>
    </div>
  );
}