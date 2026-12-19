\"use server";

import { redirect } from "next/navigation";
import type { BookingStatus, PropertyStatus, TitleType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export async function savePlot(form: FormData) {
  await requireAdmin();

  const id = String(form.get("id") ?? "");
  const back = String(form.get("back") ?? "/admin");
  const title = String(form.get("title") ?? "").trim();
  const ownerPrice = Number(form.get("ownerPrice"));
  const commission = Number(form.get("commission"));
  const sizeAcres = Number(form.get("sizeAcres"));
  const latApprox = Number(form.get("latApprox"));
  const lngApprox = Number(form.get("lngApprox"));

  const numbersOk = [ownerPrice, commission, sizeAcres, latApprox, lngApprox].every(
    Number.isFinite
  );
  if (!title || !numbersOk) {
    redirect(
      `${back}?error=${encodeURIComponent("Check the title, size, prices and map position")}`
    );
  }

  const existing = id
    ? await prisma.property.findUnique({ where: { id }, select: { verifiedAt: true } })
    : null;
  const verified = form.get("verified") === "on";

  const data = {
    title,
    description: String(form.get("description") ?? "").trim(),
    county: String(form.get("county") ?? "").trim(),
    area: String(form.get("area") ?? "").trim(),
    town: String(form.get("town") ?? "").trim(),
    sizeAcres,
    titleType: String(form.get("titleType")) as TitleType,
    status: String(form.get("status")) as PropertyStatus,
    ownerPrice,
    commission,
    publicPrice: ownerPrice + commission, // always calculated here, never typed in
    latApprox,
    lngApprox,
    verified,
    // Keep the original verification date if the plot was already verified
    verifiedAt: verified ? (existing?.verifiedAt ?? new Date()) : null,
    visitReport: String(form.get("visitReport") ?? "").trim() || null,
    isDemo: form.get("isDemo") === "on",
  };

  if (id) {
    await prisma.property.update({ where: { id }, data });
    redirect(`/admin?ok=${encodeURIComponent("Plot updated")}`);
  }

  const slug = `${slugify(title) || "plot"}-${Date.now().toString(36)}`;
  await prisma.property.create({ data: { ...data, slug } });
  redirect(`/admin?ok=${encodeURIComponent("Plot added")}`);
}

export async function deletePlot(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  await prisma.property.delete({ where: { id } });
  redirect(`/admin?ok=${encodeURIComponent("Plot deleted")}`);
}

export async function setBookingStatus(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status")) as BookingStatus;
  await prisma.visitBooking.update({ where: { id }, data: { status } });
  redirect(`/admin?ok=${encodeURIComponent("Booking updated")}`);
}