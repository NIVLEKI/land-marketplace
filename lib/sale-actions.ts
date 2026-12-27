"use server";

import { redirect } from "next/navigation";
import type { QuotePurpose, QuoteStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { closeSale, type SaleSummary } from "@/lib/sale";

// Every action here checks the admin login first.

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

const quotesUrl = (kind: "ok" | "error", message: string, open?: string) =>
  `/admin/quotes?${kind}=${encodeURIComponent(message)}${open ? `&open=${open}` : ""}`;

function describeSale(s: SaleSummary) {
  if (s.alreadySold) return "This plot was already marked as sold.";
  const parts = [
    "Sale completed. The plot is marked as sold.",
    `${s.cancelledBookings} other visit ${s.cancelledBookings === 1 ? "request was" : "requests were"} cancelled`,
    `${s.cancelledQuotes} other ${s.cancelledQuotes === 1 ? "quote was" : "quotes were"} cancelled`,
    `${s.notified} ${s.notified === 1 ? "member was" : "members were"} notified.`,
  ];
  let text = `${parts[0]} ${parts[1]}, ${parts[2]} and ${parts[3]}`;
  if (s.paidNeedingReview > 0) {
    text += ` ${s.paidNeedingReview} paid ${s.paidNeedingReview === 1 ? "visit needs" : "visits need"} a refund or credit decision.`;
  }
  return text;
}

// Which status a quote may move to. Completed, cancelled and replaced are final.
const ALLOWED: Record<string, QuoteStatus[]> = {
  DRAFT: ["SENT", "CANCELLED"],
  SENT: ["ACCEPTED", "COMPLETED", "CANCELLED"],
  ACCEPTED: ["COMPLETED", "CANCELLED"],
};

export async function setQuoteStatusAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const to = String(form.get("to") ?? "") as QuoteStatus;

  const quote = await prisma.quote.findUnique({ where: { id } });
  if (!quote) redirect(quotesUrl("error", "Quote not found"));

  if (!ALLOWED[quote.status]?.includes(to)) {
    redirect(quotesUrl("error", "This quote is locked. A finished quote cannot be changed."));
  }
  if (to === "COMPLETED" && quote.purpose === "SALE") {
    redirect(quotesUrl("error", "Use Complete sale for a sale quote, so the plot is closed properly.", id));
  }

  const now = new Date();
  const reason =
    to === "CANCELLED" ? "Cancelled by the team" : to === "COMPLETED" ? "Completed" : null;

  // The status in the condition stops two quick clicks from applying twice
  const result = await prisma.quote.updateMany({
    where: { id, status: quote.status },
    data: {
      status: to,
      statusReason: reason,
      statusChangedAt: now,
      ...(to === "SENT" ? { sentAt: now } : {}),
    },
  });
  if (result.count === 0) redirect(quotesUrl("error", "This quote was just changed. Please check it.", id));

  if (to === "SENT" && quote.userId) {
    await prisma.notification.create({
      data: {
        userId: quote.userId,
        kind: "QUOTE_SENT",
        title: "You have a new quote",
        body: `We have sent you a quote for ${quote.plotTitle}.`,
        href: quote.bookingId ? "/account/visits" : "/account/land",
      },
    });
  }

  if (to === "CANCELLED") {
    if (quote.sentAt && quote.userId) {
      await prisma.notification.create({
        data: {
          userId: quote.userId,
          kind: "QUOTE_CANCELLED",
          title: "A quote was withdrawn",
          body: `The quote for ${quote.plotTitle} was withdrawn. Contact us if you have questions.`,
          href: quote.bookingId ? "/account/visits" : "/account/land",
        },
      });
    }
    // If that was the only open quote for the request, the request goes back to waiting for a quote
    if (quote.bookingId) {
      const stillOpen = await prisma.quote.count({
        where: { bookingId: quote.bookingId, status: { in: ["DRAFT", "SENT", "ACCEPTED"] } },
      });
      if (stillOpen === 0) {
        await prisma.visitBooking.updateMany({
          where: { id: quote.bookingId, status: "QUOTED" },
          data: { status: "REQUESTED" },
        });
      }
    }
  }

  const label: Record<string, string> = {
    SENT: "Marked as sent",
    ACCEPTED: "Marked as accepted",
    COMPLETED: "Marked as completed",
    CANCELLED: "Quote cancelled",
  };
  redirect(quotesUrl("ok", label[to] ?? "Quote updated", id));
}

// Completing a sale quote closes the whole sale
export async function completeSaleAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("quoteId") ?? "");
  const winnerBookingId = String(form.get("winnerBookingId") ?? "") || null;

  const quote = await prisma.quote.findUnique({
    where: { id },
    select: { id: true, status: true, purpose: true, propertyId: true },
  });
  if (!quote || !quote.propertyId) redirect(quotesUrl("error", "Quote not found"));
  if (quote.purpose !== "SALE") {
    redirect(quotesUrl("error", "Only a sale quote can complete a sale", id));
  }
  if (quote.status !== "SENT" && quote.status !== "ACCEPTED") {
    redirect(quotesUrl("error", "Send the quote before completing the sale", id));
  }

  const summary = await closeSale({
    propertyId: quote.propertyId,
    completedQuoteId: quote.id,
    winnerBookingId,
  });
  redirect(quotesUrl("ok", describeSale(summary), id));
}

// A sale that happened without a quote, for example a plot sold outside the site
export async function markPlotSoldAction(form: FormData) {
  await requireAdmin();
  const propertyId = String(form.get("propertyId") ?? "");

  const plot = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { status: true },
  });
  if (!plot) redirect(`/admin?error=${encodeURIComponent("Plot not found")}`);
  if (plot.status !== "AVAILABLE" && plot.status !== "UNDER_OFFER") {
    redirect(`/admin?error=${encodeURIComponent("Only a listed plot can be marked as sold")}`);
  }

  const summary = await closeSale({ propertyId });
  redirect(`/admin?ok=${encodeURIComponent(describeSale(summary))}`);
}

export async function setQuotePurposeAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const purpose = String(form.get("purpose") ?? "") as QuotePurpose;
  if (purpose !== "VISIT" && purpose !== "SALE") redirect(quotesUrl("error", "Choose a quote type", id));

  const result = await prisma.quote.updateMany({
    where: { id, status: { in: ["DRAFT", "SENT", "ACCEPTED"] } },
    data: { purpose },
  });
  if (result.count === 0) redirect(quotesUrl("error", "A finished quote cannot be changed.", id));
  redirect(quotesUrl("ok", "Quote type saved", id));
}

// Only quotes that never went anywhere, or are finished and replaced or cancelled, can be deleted
export async function deleteQuoteAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");

  const result = await prisma.quote.deleteMany({
    where: { id, status: { in: ["DRAFT", "CANCELLED", "SUPERSEDED"] } },
  });
  if (result.count === 0) {
    redirect(quotesUrl("error", "This quote cannot be deleted. Completed quotes are kept as the record of the sale.", id));
  }
  redirect(quotesUrl("ok", "Quote deleted"));
}