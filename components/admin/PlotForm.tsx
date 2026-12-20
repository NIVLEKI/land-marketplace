import type { Property } from "@prisma/client";
import { savePlot } from "@/lib/admin-actions";
import { KENYA_COUNTIES } from "@/lib/format";

const TITLE_TYPES = ["TITLE_DEED", "LEASE", "ALLOTMENT_LETTER", "OTHER"];
const STATUSES = ["PENDING", "AVAILABLE", "UNDER_OFFER", "SOLD"];

export default function PlotForm({
  plot,
  back,
  error,
}: {
  plot?: Property;
  back: string;
  error?: string;
}) {
  const input = "mt-1 w-full rounded border border-[#E0D9C5] bg-[#FFFCF4] p-2";
  const label = "block text-sm font-medium";

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
        {plot ? "Edit plot" : "New plot"}
      </h1>

      {error && (
        <p className="mt-4 rounded bg-[#111111] px-4 py-3 text-[#F7F3E8]">{error}</p>
      )}

      <form action={savePlot} className="mt-6 grid gap-4 md:grid-cols-2">
        <input type="hidden" name="id" value={plot?.id ?? ""} />
        <input type="hidden" name="back" value={back} />

        <label className={`${label} md:col-span-2`}>
          Title
          <input name="title" required defaultValue={plot?.title ?? ""} className={input} />
        </label>

        <label className={`${label} md:col-span-2`}>
          Description
          <textarea name="description" rows={3} defaultValue={plot?.description ?? ""} className={input} />
        </label>

          <label className={label}>County
          <select name="county" required defaultValue={plot?.county ?? ""} className={input}>
            <option value="" disabled>Choose a county</option>
            {KENYA_COUNTIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Town
          <input name="town" defaultValue={plot?.town ?? ""} className={input} />
        </label>
        <label className={label}>
          Area (e.g. Chinga)
          <input name="area" required defaultValue={plot?.area ?? ""} className={input} />
        </label>
        <label className={label}>
          Size in acres
          <input name="sizeAcres" type="number" step="0.001" required defaultValue={plot?.sizeAcres ?? ""} className={input} />
        </label>

        <label className={label}>
          Title type
          <select name="titleType" defaultValue={plot?.titleType ?? "TITLE_DEED"} className={input}>
            {TITLE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Status
          <select name="status" defaultValue={plot?.status ?? "AVAILABLE"} className={input}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        <label className={label}>
          Owner price (KES, what the owner gets)
          <input name="ownerPrice" type="number" required defaultValue={plot?.ownerPrice ?? ""} className={input} />
        </label>
        <label className={label}>
          Your commission (KES)
          <input name="commission" type="number" required defaultValue={plot?.commission ?? 200000} className={input} />
        </label>

        <p className="text-sm text-[#55584F] md:col-span-2">
          Buyers will see: {plot ? `KES ${plot.publicPrice.toLocaleString("en-US")}` : "owner price plus commission, calculated on save"}
        </p>

        <label className={label}>
          Map latitude (approximate)
          <input name="latApprox" type="number" step="any" required defaultValue={plot?.latApprox ?? -0.55} className={input} />
        </label>
        <label className={label}>
          Map longitude (approximate)
          <input name="lngApprox" type="number" step="any" required defaultValue={plot?.lngApprox ?? 36.95} className={input} />
        </label>

        <label className={`${label} md:col-span-2`}>
          Visit report (what you found on the ground)
          <textarea name="visitReport" rows={3} defaultValue={plot?.visitReport ?? ""} className={input} />
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input name="verified" type="checkbox" defaultChecked={plot?.verified ?? false} />
          Visited and verified
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input name="isDemo" type="checkbox" defaultChecked={plot?.isDemo ?? false} />
          Demo listing (shows the demo label)
        </label>

        <button
          type="submit"
          className="rounded bg-[#1B4D2E] px-5 py-3 font-semibold text-white hover:bg-[#14391F] md:col-span-2"
        >
          {plot ? "Save changes" : "Add plot"}
        </button>
      </form>
    </div>
  );
}