import { formatKES } from "@/lib/format";
import type { QuoteLine } from "@/lib/fees";

// Turn a Kenyan phone number into the format WhatsApp links need (2547XXXXXXXX)
export function toWhatsAppNumber(phone: string): string | null {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9 && /^[17]/.test(digits)) return `254${digits}`;
  return null;
}

// The text you send to the requester. It is private to them: it is never shown on the site.
export function buildQuoteMessage(input: {
  audience: "BUYER" | "SELLER";
  clientName: string;
  plotTitle: string;
  ownerPrice: number;
  listedPrice: number;
  lines: QuoteLine[];
  totals: { buyerTotal: number; sellerNet: number };
}): string {
  const { audience, clientName, plotTitle, ownerPrice, listedPrice, lines, totals } = input;
  const name = clientName.trim() || "there";
  const mine = lines.filter((l) => l.payer === audience && l.amount > 0);

  if (audience === "BUYER") {
    return [
      `Hello ${name},`,
      "",
      `Thank you for your interest in ${plotTitle}.`,
      "",
      "Here is your quote:",
      `- Plot price: ${formatKES(listedPrice)}`,
      ...mine.map((l) => `- ${l.label.trim() || "Fee"}: ${formatKES(l.amount)}`),
      `Total: ${formatKES(totals.buyerTotal)}`,
      "",
      "Reply to confirm and we will send the payment request and arrange your visit.",
    ].join("\n");
  }

  return [
    `Hello ${name},`,
    "",
    `Thank you for listing ${plotTitle} with us.`,
    "",
    `Based on the agreed price of ${formatKES(ownerPrice)}, here is the breakdown:`,
    ...mine.map((l) => `- ${l.label.trim() || "Fee"}: ${formatKES(l.amount)}`),
    `You would receive: ${formatKES(totals.sellerNet)}`,
    "",
    "Reply to confirm and we will go ahead with the visit and the listing.",
  ].join("\n");
}