import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { KENYA_COUNTIES, formatSize } from "@/lib/format";
import { getMember } from "@/lib/member";

export const runtime = "nodejs";

const TITLE_TYPES = ["TITLE_DEED", "LEASE", "ALLOTMENT_LETTER", "OTHER"] as const;
type TitleTypeValue = (typeof TITLE_TYPES)[number];

// Centre of Kenya. Placeholder until the admin sets the real map position.
const DEFAULT_LAT = 0.0236;
const DEFAULT_LNG = 37.9062;

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid request");
  }

  // Bots fill the hidden field. Pretend it worked, and save nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const county = String(body.county ?? "").trim();
  const town = String(body.town ?? "").trim();
  const description = String(body.description ?? "").trim();
  const sizeAcres = Number(body.sizeAcres);
  const askingPrice = Math.round(Number(body.askingPrice));
  const titleType = String(body.titleType ?? "") as TitleTypeValue;

  if (name.length < 2) return bad("Please enter your name");
  if (!/^\+?[0-9 ]{9,15}$/.test(phone)) return bad("Please enter a valid phone number");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please enter a valid email address");
  if (!KENYA_COUNTIES.includes(county)) return bad("Please choose a county");
  if (town.length < 2 || town.length > 80) return bad("Please enter the town or area");
  if (!Number.isFinite(sizeAcres) || sizeAcres <= 0 || sizeAcres > 100000) {
    return bad("Please enter the size in acres");
  }
  if (!TITLE_TYPES.includes(titleType)) return bad("Please choose a title type");
  if (!Number.isFinite(askingPrice) || askingPrice < 10000 || askingPrice > 2_000_000_000) {
    return bad("Please enter your asking price in KES");
  }
  if (description.length > 1500) return bad("Please keep the notes under 1500 characters");
  if (body.confirmOwnership !== true) {
    return bad("Please confirm that you own the land or are authorised to sell it");
  }

const member = await getMember();
let owner: { id: string };

if (member) {
  // A signed-in member sells under their own account
  owner = member;
  await prisma.user.update({ where: { id: member.id }, data: { wantsToSell: true } });
} else {
  const existing = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (existing?.passwordHash) {
    return bad("This email has an account. Please sign in to send your land details.");
  }
  owner =
    existing ??
    (await prisma.user.create({
      data: { name, phone, email: email || null, role: "OWNER" },
    }));
}

  const title = `${formatSize(sizeAcres)} plot in ${town}, ${county}`;

  await prisma.property.create({
    data: {
      slug: `${slugify(title) || "plot"}-${Date.now().toString(36)}`,
      title,
      description: description || "Submitted by the owner. Details to be confirmed after our visit.",
      county,
      area: town,
      town,
      sizeAcres,
      titleType,
      status: "PENDING", // never public until the admin reviews and publishes it
      ownerPrice: askingPrice,
      commission: 0,
      publicPrice: askingPrice,
      latApprox: DEFAULT_LAT,
      lngApprox: DEFAULT_LNG,
      verified: false,
      isDemo: false,
      ownerId: owner.id,
    },
  });

  return NextResponse.json({ ok: true });
}