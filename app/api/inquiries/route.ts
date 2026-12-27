import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Bots fill the hidden field. Pretend it worked, and save nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const slug = String(body.slug ?? "");
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (name.length < 2) {
    return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
  }
  if (!/^\+?[0-9 ]{9,15}$/.test(phone)) {
    return NextResponse.json({ error: "Please enter a valid phone number" }, { status: 400 });
  }
  if (message.length < 5) {
    return NextResponse.json({ error: "Please write your question" }, { status: 400 });
  }
  if (message.length > 1000) {
    return NextResponse.json(
      { error: "Please keep your question under 1000 characters" },
      { status: 400 }
    );
  }

  const property = await prisma.property.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });
  if (!property || property.status === "PENDING" || property.status === "SOLD") {
    return NextResponse.json({ error: "This plot was not found" }, { status: 404 });
  }

  await prisma.inquiry.create({
    data: { propertyId: property.id, name, phone, message },
  });

  return NextResponse.json({ ok: true });
}