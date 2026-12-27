import { prisma } from "@/lib/prisma";

const DEFAULT_SOLD_HOURS = 48;

// How many hours the red SOLD mark stays on a plot. Editable in the Setting table.
export async function getSoldHours(): Promise<number> {
  const row = await prisma.setting.findUnique({ where: { key: "sold_badge_hours" } });
  const hours = Number(row?.value);
  return Number.isFinite(hours) && hours >= 1 && hours <= 720 ? hours : DEFAULT_SOLD_HOURS;
}

// Plots sold after this moment still show on the site with the SOLD mark
export async function soldCutoff(): Promise<Date> {
  const hours = await getSoldHours();
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export type SaleSummary = {
  alreadySold: boolean;
  cancelledBookings: number;
  cancelledQuotes: number;
  notified: number;
  paidNeedingReview: number;
};

const OPEN_QUOTE = ["DRAFT", "SENT", "ACCEPTED"] as const;
const OPEN_BOOKING = ["REQUESTED", "QUOTED", "PAID", "CONFIRMED"] as const;

// Closes the sale of a plot in one step:
//  - the plot becomes SOLD (private record, with the time)
//  - the winning visit request and the seller's sale quote are completed
//  - every other open visit request and quote for the plot is cancelled
//  - each member affected gets a notice in their account
// Call it only from admin actions that have already checked the admin login.
export async function closeSale(input: {
  propertyId: string;
  completedQuoteId?: string | null;
  winnerBookingId?: string | null;
}): Promise<SaleSummary> {
  const property = await prisma.property.findUnique({
    where: { id: input.propertyId },
    select: { id: true, title: true, status: true, ownerId: true },
  });
  if (!property) throw new Error("Plot not found");

  if (property.status === "SOLD") {
    return { alreadySold: true, cancelledBookings: 0, cancelledQuotes: 0, notified: 0, paidNeedingReview: 0 };
  }

  const completedQuote = input.completedQuoteId
    ? await prisma.quote.findUnique({
        where: { id: input.completedQuoteId },
        select: { id: true, bookingId: true },
      })
    : null;

  const winnerBookingId = input.winnerBookingId || completedQuote?.bookingId || null;
  const winnerBooking = winnerBookingId
    ? await prisma.visitBooking.findUnique({ where: { id: winnerBookingId }, select: { userId: true } })
    : null;

  const [openQuotes, openBookings] = await Promise.all([
    prisma.quote.findMany({
      where: { propertyId: property.id, status: { in: [...OPEN_QUOTE] } },
      select: { id: true, userId: true, bookingId: true, purpose: true },
    }),
    prisma.visitBooking.findMany({
      where: { propertyId: property.id, status: { in: [...OPEN_BOOKING] } },
      select: {
        id: true,
        userId: true,
        payments: { where: { status: "SUCCESS" }, select: { id: true } },
      },
    }),
  ]);

  // Quotes: the winner's and the seller's sale quotes are completed. Everything else is cancelled.
  const completeQuoteIds: string[] = [];
  const cancelQuotes: { id: string; userId: string | null }[] = [];
  for (const q of openQuotes) {
    const winnerSide =
      q.id === completedQuote?.id || (winnerBookingId !== null && q.bookingId === winnerBookingId);
    const sellerSide = q.bookingId === null && q.purpose === "SALE";
    if (winnerSide || sellerSide) completeQuoteIds.push(q.id);
    else cancelQuotes.push({ id: q.id, userId: q.userId });
  }
  if (completedQuote && !completeQuoteIds.includes(completedQuote.id)) {
    completeQuoteIds.push(completedQuote.id);
  }

  // Visit requests: the winner's is completed. Every other open one is cancelled.
  const bookingsToCancel = openBookings.filter((b) => b.id !== winnerBookingId);
  const cancelPaid = bookingsToCancel.filter((b) => b.payments.length > 0).map((b) => b.id);
  const cancelUnpaid = bookingsToCancel.filter((b) => b.payments.length === 0).map((b) => b.id);

  // One notice per affected member, even if they had a request and a quote
  const affected = new Map<string, { booking: boolean; quote: boolean }>();
  for (const b of bookingsToCancel) {
    if (!b.userId) continue;
    const entry = affected.get(b.userId) ?? { booking: false, quote: false };
    entry.booking = true;
    affected.set(b.userId, entry);
  }
  for (const q of cancelQuotes) {
    if (!q.userId) continue;
    const entry = affected.get(q.userId) ?? { booking: false, quote: false };
    entry.quote = true;
    affected.set(q.userId, entry);
  }
  if (winnerBooking?.userId) affected.delete(winnerBooking.userId);
  if (property.ownerId) affected.delete(property.ownerId);

  const notes: { userId: string; kind: string; title: string; body: string; href: string }[] = [];
  for (const [userId, what] of affected) {
    const parts =
      what.booking && what.quote
        ? "visit request and quote were"
        : what.booking
        ? "visit request was"
        : "quote was";
    notes.push({
      userId,
      kind: "PLOT_SOLD",
      title: "This plot is no longer available",
      body: `${property.title} has been sold, so your ${parts} cancelled.`,
      href: "/account/visits",
    });
  }
  if (winnerBooking?.userId) {
    notes.push({
      userId: winnerBooking.userId,
      kind: "PURCHASE_COMPLETE",
      title: "Your purchase is complete",
      body: `We have recorded the purchase of ${property.title}. Thank you.`,
      href: "/account/visits",
    });
  }
  if (property.ownerId) {
    notes.push({
      userId: property.ownerId,
      kind: "PLOT_SOLD_OWNER",
      title: "Your plot has been sold",
      body: `${property.title} has been sold. We will be in touch about the next steps.`,
      href: "/account/land",
    });
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.property.update({
      where: { id: property.id },
      data: { status: "SOLD", soldAt: now, soldQuoteId: completedQuote?.id ?? null },
    }),
    prisma.quote.updateMany({
      where: { id: { in: completeQuoteIds } },
      data: { status: "COMPLETED", statusReason: "Sale completed", statusChangedAt: now },
    }),
    prisma.quote.updateMany({
      where: { id: { in: cancelQuotes.map((q) => q.id) } },
      data: { status: "CANCELLED", statusReason: "Plot sold", statusChangedAt: now },
    }),
    prisma.visitBooking.updateMany({
      where: { id: winnerBookingId ?? "none" },
      data: { status: "COMPLETED", statusReason: "Purchase completed" },
    }),
    prisma.visitBooking.updateMany({
      where: { id: { in: cancelUnpaid } },
      data: { status: "CANCELLED", statusReason: "This plot has been sold." },
    }),
    prisma.visitBooking.updateMany({
      where: { id: { in: cancelPaid } },
      data: {
        status: "CANCELLED",
        statusReason: "This plot has been sold. We will contact you about your payment.",
      },
    }),
    prisma.notification.createMany({ data: notes }),
  ]);

  return {
    alreadySold: false,
    cancelledBookings: bookingsToCancel.length,
    cancelledQuotes: cancelQuotes.length,
    notified: notes.length,
    paidNeedingReview: cancelPaid.length,
  };
}