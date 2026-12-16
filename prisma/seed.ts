import { PrismaClient, PropertyStatus, TitleType } from "@prisma/client";

const prisma = new PrismaClient();

// ALL LISTINGS BELOW ARE FICTIONAL DEMO DATA.
// Place names are real (for realism), but plots, owners, prices and coordinates are made up.
// Coordinates are deliberately approximate (town-level) so no pin lands on a real person's plot.
const BASE = { lat: -0.55, lng: 36.95 }; // approx Othaya area, adjust later

const COMMISSION = 200_000;

const demo = [
  {
    slug: "demo-chinga-quarter-acre",
    title: "Quarter acre plot near Chinga market",
    area: "Chinga",
    sizeAcres: 0.25,
    ownerPrice: 900_000,
    titleType: TitleType.TITLE_DEED,
    verified: true,
    visitReport:
      "DEMO: Murram road access, power on the roadside, water point about 300m away.",
  },
  {
    slug: "demo-muirungi-half-acre",
    title: "Half acre, gentle slope, Muirungi",
    area: "Muirungi",
    sizeAcres: 0.5,
    ownerPrice: 1_600_000,
    titleType: TitleType.TITLE_DEED,
    verified: true,
    visitReport:
      "DEMO: Tarmac within 1km, tea farms on both sides, good for a home or farming.",
  },
  {
    slug: "demo-othaya-one-acre",
    title: "One acre farmland with a seasonal stream",
    area: "Othaya Town outskirts",
    sizeAcres: 1,
    ownerPrice: 3_000_000, // matches the pitch example: 3,000,000 + 200,000 = 3,200,000
    titleType: TitleType.TITLE_DEED,
    verified: true,
    visitReport: "DEMO: Fenced on two sides, stream along the lower boundary.",
  },
  {
    slug: "demo-chinga-eighth-acre",
    title: "Eighth acre residential plot, Chinga",
    area: "Chinga",
    sizeAcres: 0.125,
    ownerPrice: 450_000,
    titleType: TitleType.ALLOTMENT_LETTER,
    verified: false,
    visitReport: null,
  },
  {
    slug: "demo-muirungi-two-acres",
    title: "Two acres, coffee and macadamia zone",
    area: "Muirungi",
    sizeAcres: 2,
    ownerPrice: 4_800_000,
    titleType: TitleType.TITLE_DEED,
    verified: true,
    visitReport: "DEMO: Existing coffee bushes, access via a shared murram road.",
  },
  {
    slug: "demo-othaya-quarter-acre-under-offer",
    title: "Quarter acre near Othaya town",
    area: "Othaya Town",
    sizeAcres: 0.25,
    ownerPrice: 1_200_000,
    titleType: TitleType.TITLE_DEED,
    verified: true,
    status: PropertyStatus.UNDER_OFFER,
    visitReport: "DEMO: Walking distance to the main road and shops.",
  },
];

async function main() {
  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: { name: "Admin", email: "admin@example.com", role: "ADMIN" },
  });

  for (const [i, p] of demo.entries()) {
    const publicPrice = p.ownerPrice + COMMISSION;
    await prisma.property.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: p.title,
        description: "DEMO LISTING. Fictional plot used for testing the platform.",
        county: "Nyeri",
        town: "Othaya",
        area: p.area,
        sizeAcres: p.sizeAcres,
        titleType: p.titleType,
        status: p.status ?? PropertyStatus.AVAILABLE,
        ownerPrice: p.ownerPrice,
        commission: COMMISSION,
        publicPrice,
        latApprox: BASE.lat + (i - 3) * 0.004,
        lngApprox: BASE.lng + ((i % 3) - 1) * 0.006,
        verified: p.verified,
        verifiedAt: p.verified ? new Date() : null,
        visitReport: p.visitReport,
        isDemo: true,
      },
    });
  }
  console.log("Seeded", demo.length, "demo properties");
}

main().finally(() => prisma.$disconnect());
