import { redirect } from "next/navigation";
import type { FeeCategory, FeeMethod, FeePayer, FeeRule } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { KENYA_COUNTIES, formatKES } from "@/lib/format";
import ConfirmButton from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";

const CATEGORIES: { value: FeeCategory; label: string }[] = [
  { value: "COMMISSION", label: "Commission" },
  { value: "VISIT_FEE", label: "Visit fee" },
  { value: "DEPOSIT", label: "Reservation deposit" },
  { value: "VERIFICATION", label: "Verification fee" },
  { value: "SERVICE", label: "Service" },
  { value: "OTHER", label: "Other" },
];
const PAYERS: { value: FeePayer; label: string }[] = [
  { value: "BUYER", label: "Buyer" },
  { value: "SELLER", label: "Seller" },
];
const METHODS: { value: FeeMethod; label: string }[] = [
  { value: "FLAT", label: "Flat amount (KES)" },
  { value: "PERCENT", label: "Percentage of the price" },
];

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

// Read and check the form. Returns either an error message or clean data.
function readRule(form: FormData) {
  const name = String(form.get("name") ?? "").trim();
  const category = String(form.get("category") ?? "") as FeeCategory;
  const payer = String(form.get("payer") ?? "") as FeePayer;
  const method = String(form.get("method") ?? "") as FeeMethod;
  const value = Number(form.get("value"));
  const minRaw = String(form.get("minAmount") ?? "").trim();
  const maxRaw = String(form.get("maxAmount") ?? "").trim();
  const county = String(form.get("county") ?? "").trim();
  const notes = String(form.get("notes") ?? "").trim();
  const active = form.get("active") === "on";

  const minAmount = minRaw === "" ? null : Math.round(Number(minRaw));
  const maxAmount = maxRaw === "" ? null : Math.round(Number(maxRaw));

  if (name.length < 2) return { error: "Give the rule a name" };
  if (!CATEGORIES.some((c) => c.value === category)) return { error: "Choose a category" };
  if (!PAYERS.some((p) => p.value === payer)) return { error: "Choose who pays" };
  if (!METHODS.some((m) => m.value === method)) return { error: "Choose flat or percentage" };
  if (!Number.isFinite(value) || value < 0) return { error: "Enter a value of 0 or more" };
  if (method === "PERCENT" && value > 100) return { error: "A percentage cannot be above 100" };
  if (minAmount !== null && (!Number.isFinite(minAmount) || minAmount < 0)) {
    return { error: "The minimum must be 0 or more" };
  }
  if (maxAmount !== null && (!Number.isFinite(maxAmount) || maxAmount < 0)) {
    return { error: "The maximum must be 0 or more" };
  }
  if (minAmount !== null && maxAmount !== null && minAmount > maxAmount) {
    return { error: "The minimum cannot be above the maximum" };
  }
  if (county && !KENYA_COUNTIES.includes(county)) return { error: "Choose a valid county" };

  return {
    data: {
      name,
      category,
      payer,
      method,
      value,
      minAmount,
      maxAmount,
      county: county || null,
      notes: notes || null,
      active,
    },
  };
}

function RuleFields({ rule }: { rule?: FeeRule }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-semibold text-ink sm:col-span-2">
        Name
        <input name="name" required defaultValue={rule?.name ?? ""} className={field} />
      </label>

      <label className="block text-sm font-semibold text-ink">
        Category
        <select name="category" defaultValue={rule?.category ?? "COMMISSION"} className={field}>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold text-ink">
        Who pays
        <select name="payer" defaultValue={rule?.payer ?? "SELLER"} className={field}>
          {PAYERS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-semibold text-ink">
        How it is worked out
        <select name="method" defaultValue={rule?.method ?? "PERCENT"} className={field}>
          {METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold text-ink">
        Value (KES or percent)
        <input
          name="value"
          type="number"
          step="any"
          min="0"
          required
          defaultValue={rule?.value ?? 0}
          className={field}
        />
      </label>

      <label className="block text-sm font-semibold text-ink">
        Minimum amount (KES, optional)
        <input name="minAmount" type="number" min="0" defaultValue={rule?.minAmount ?? ""} className={field} />
      </label>
      <label className="block text-sm font-semibold text-ink">
        Maximum amount (KES, optional)
        <input name="maxAmount" type="number" min="0" defaultValue={rule?.maxAmount ?? ""} className={field} />
      </label>

      <label className="block text-sm font-semibold text-ink sm:col-span-2">
        County (leave on All counties for a general rule)
        <select name="county" defaultValue={rule?.county ?? ""} className={field}>
          <option value="">All counties</option>
          {KENYA_COUNTIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-semibold text-ink sm:col-span-2">
        Notes (internal)
        <textarea name="notes" rows={2} defaultValue={rule?.notes ?? ""} className={field} />
      </label>

      <label className="flex items-center gap-2 text-sm text-ink sm:col-span-2">
        <input name="active" type="checkbox" defaultChecked={rule?.active ?? true} />
        Active (the calculator only uses active rules)
      </label>
    </div>
  );
}

function describe(rule: FeeRule) {
  const amount = rule.method === "PERCENT" ? `${rule.value}%` : formatKES(rule.value);
  const limits = [
    rule.minAmount != null ? `min ${formatKES(rule.minAmount)}` : "",
    rule.maxAmount != null ? `max ${formatKES(rule.maxAmount)}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return limits ? `${amount} (${limits})` : amount;
}

export default async function FeesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;

  async function createRule(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const result = readRule(form);
    if ("error" in result) redirect(`/admin/fees?error=${encodeURIComponent(result.error!)}`);
    await prisma.feeRule.create({ data: result.data! });
    redirect(`/admin/fees?ok=${encodeURIComponent("Rule added")}`);
  }

  async function updateRule(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const id = String(form.get("id") ?? "");
    const result = readRule(form);
    if ("error" in result) redirect(`/admin/fees?error=${encodeURIComponent(result.error!)}`);
    await prisma.feeRule.update({ where: { id }, data: result.data! });
    redirect(`/admin/fees?ok=${encodeURIComponent("Rule saved")}`);
  }

  async function toggleRule(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const id = String(form.get("id") ?? "");
    const rule = await prisma.feeRule.findUnique({ where: { id } });
    if (rule) {
      await prisma.feeRule.update({ where: { id }, data: { active: !rule.active } });
    }
    redirect(`/admin/fees?ok=${encodeURIComponent(rule?.active ? "Rule switched off" : "Rule switched on")}`);
  }

  async function deleteRule(form: FormData) {
    "use server";
    if (!(await isAdmin())) redirect("/admin/login");
    const id = String(form.get("id") ?? "");
    await prisma.feeRule.delete({ where: { id } });
    redirect(`/admin/fees?ok=${encodeURIComponent("Rule deleted")}`);
  }

  const rules = await prisma.feeRule.findMany({
    orderBy: [{ category: "asc" }, { county: "asc" }, { name: "asc" }],
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">Fees</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          These rules are internal. Nothing here appears on the public site. The
          quote calculator uses the active rules, and a county rule replaces the
          general rule with the same category, payer and name. Change an amount
          here whenever you agree something new, with no code change.
        </p>
      </div>

      {ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{ok}</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      <details className="rounded-2xl border border-line bg-sand p-5" open={rules.length === 0}>
        <summary className="cursor-pointer font-semibold text-ink">Add a rule</summary>
        <form action={createRule} className="mt-4 space-y-4">
          <RuleFields />
          <button
            type="submit"
            className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
          >
            Add rule
          </button>
        </form>
      </details>

      {rules.length === 0 && (
        <p className="rounded-2xl border border-line bg-sand p-6 text-muted">
          No rules yet. Add the first one above.
        </p>
      )}

      {CATEGORIES.map((cat) => {
        const inCategory = rules.filter((r) => r.category === cat.value);
        if (inCategory.length === 0) return null;
        return (
          <section key={cat.value}>
            <h2 className="text-lg font-bold">{cat.label}</h2>
            <ul className="mt-3 space-y-3">
              {inCategory.map((rule) => (
                <li key={rule.id}>
                  <details className="rounded-2xl border border-line bg-sand p-4">
                    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{rule.name}</span>
                      <span className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-cream px-2.5 py-1 font-medium text-ink">
                          {PAYERS.find((p) => p.value === rule.payer)?.label} pays
                        </span>
                        <span className="rounded-full bg-cream px-2.5 py-1 font-medium text-ink">
                          {rule.county ?? "All counties"}
                        </span>
                        <span className="rounded-full bg-forest px-2.5 py-1 font-semibold text-cream">
                          {describe(rule)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 font-semibold ${
                            rule.active ? "bg-mint text-forest" : "bg-ink text-cream"
                          }`}
                        >
                          {rule.active ? "Active" : "Off"}
                        </span>
                      </span>
                    </summary>

                    <form action={updateRule} className="mt-4 space-y-4">
                      <input type="hidden" name="id" value={rule.id} />
                      <RuleFields rule={rule} />
                      <button
                        type="submit"
                        className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
                      >
                        Save changes
                      </button>
                    </form>

                    <div className="mt-4 flex flex-wrap gap-3 border-t border-line pt-4">
                      <form action={toggleRule}>
                        <input type="hidden" name="id" value={rule.id} />
                        <button
                          type="submit"
                          className="rounded-lg border border-forest px-4 py-2 text-sm font-semibold text-forest hover:bg-mint"
                        >
                          {rule.active ? "Switch off" : "Switch on"}
                        </button>
                      </form>
                      <form action={deleteRule}>
                        <input type="hidden" name="id" value={rule.id} />
                        <ConfirmButton
                          message={`Delete the rule "${rule.name}"? Saved quotes keep their own figures.`}
                          className="rounded-lg border border-[#8B1E1E] px-4 py-2 text-sm font-semibold text-[#8B1E1E] hover:bg-[#F6E3E3]"
                        >
                          Delete
                        </ConfirmButton>
                      </form>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}