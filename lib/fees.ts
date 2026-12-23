// Fee calculation. It contains NO amounts. Every figure comes from the rules
// that the admin edits on the Fees page, so nothing is hardcoded here.

export type Payer = "BUYER" | "SELLER";
export type CommissionModeValue = "DEDUCT_FROM_SELLER" | "ADD_TO_PRICE";

export type RuleLite = {
  id: string;
  name: string;
  category: string;
  payer: Payer;
  method: "FLAT" | "PERCENT";
  value: number;
  minAmount: number | null;
  maxAmount: number | null;
  county: string | null;
  active: boolean;
  notes: string | null;
};

export type QuoteLine = {
  label: string;
  payer: Payer;
  amount: number;
  revenue: boolean; // true when the money is ours, false for pass-through costs
  ruleId?: string;
  category?: string;
};

// What one rule comes to for a given price, after the minimum and maximum
export function ruleAmount(rule: RuleLite, price: number): number {
  let amount = rule.method === "PERCENT" ? (price * rule.value) / 100 : rule.value;
  if (rule.minAmount != null) amount = Math.max(amount, rule.minAmount);
  if (rule.maxAmount != null) amount = Math.min(amount, rule.maxAmount);
  return Math.round(amount);
}

// The active rules that apply to a plot in a county.
// A county rule replaces the general rule with the same category, payer and name.
export function applicableRules(rules: RuleLite[], county: string): RuleLite[] {
  const wanted = county.trim().toLowerCase();
  const matches = rules.filter(
    (r) => r.active && (!r.county || r.county.trim().toLowerCase() === wanted)
  );

  const chosen = new Map<string, RuleLite>();
  for (const rule of matches) {
    const key = `${rule.category}|${rule.payer}|${rule.name.trim().toLowerCase()}`;
    const current = chosen.get(key);
    if (!current || (rule.county && !current.county)) chosen.set(key, rule);
  }
  return [...chosen.values()];
}

// Commission is paid by the seller (taken from their proceeds) or added on top of the price.
export function commissionPayer(mode: CommissionModeValue): Payer {
  return mode === "ADD_TO_PRICE" ? "BUYER" : "SELLER";
}

// Turn the applicable rules into editable quote lines
export function buildLines(
  rules: RuleLite[],
  price: number,
  mode: CommissionModeValue
): QuoteLine[] {
  return rules.map((rule) => ({
    label: rule.name,
    payer: rule.category === "COMMISSION" ? commissionPayer(mode) : rule.payer,
    amount: ruleAmount(rule, price),
    revenue: true,
    ruleId: rule.id,
    category: rule.category,
  }));
}

// ownerPrice  = what the owner agreed with us
// listedPrice = the price buyers see on the site (defaults to the owner price)
export function computeTotals(
  ownerPrice: number,
  lines: QuoteLine[],
  listedPrice: number = ownerPrice
) {
  const sum = (items: QuoteLine[]) => items.reduce((total, l) => total + l.amount, 0);

  const buyerFees = sum(lines.filter((l) => l.payer === "BUYER"));
  const sellerFees = sum(lines.filter((l) => l.payer === "SELLER"));

  // Margin already built into the listed price (listed price minus owner price)
  const builtIn = listedPrice - ownerPrice;

  return {
    buyerFees,
    sellerFees,
    builtIn,
    buyerTotal: listedPrice + buyerFees, // buyers always start from the price they saw on the site
    sellerNet: ownerPrice - sellerFees, // the seller always starts from the price agreed with the owner
    ourRevenue: builtIn + sum(lines.filter((l) => l.revenue)),
  };
}