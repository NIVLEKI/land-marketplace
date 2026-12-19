import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const form = await req.formData();

  const slug = String(form.get("slug") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim() || null;
  const visitDate = String(form.get("visitDate") ?? "");
  const terms = form.get("terms") === "on";

  const bookPage = `/properties/${slug}/book`;
  const fail = (message: string) =>
    NextResponse.redirect(
      new URL(`${bookPage}?error=${encodeURIComponent(message)}`, req.url),
      303
    );

  if (!name) return fail("Please enter your name");
  if (!/^\+?[0-9 ]{9,15}$/.test(phone)) return fail("Please enter a valid phone number");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) return fail("Please choose a visit date");

  const today = new Date().toISOString().slice(0, 10);
  if (visitDate < today) return fail("The visit date must be today or later");
  if (!terms) return fail("Please tick the box to confirm the terms");

  const property = await prisma.property.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });
  if (!property || property.status === "PENDING" || property.status === "SOLD") {
    return fail("This plot is not available for visits");
  }

  await prisma.visitBooking.create({
    data: {
      propertyId: property.id,
      buyerName: name,
      buyerPhone: phone,
      buyerEmail: email,
      visitDate: new Date(`${visitDate}T00:00:00`),
      acceptedTerms: true,
      status: "REQUESTED",
    },
  });

  return NextResponse.redirect(new URL(`${bookPage}?sent=1`, req.url), 303);
}