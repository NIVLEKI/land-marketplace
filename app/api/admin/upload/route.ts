import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin, PHOTO_BUCKET } from "@/lib/supabase";

export const runtime = "nodejs";

// Vercel rejects request bodies over about 4.5 MB, so photos must be resized first.
const MAX_BYTES = 4 * 1024 * 1024;

function back(req: Request, message: string, kind: "ok" | "error") {
  const url = new URL("/admin", req.url);
  url.searchParams.set(kind, message);
  return NextResponse.redirect(url, 303);
}

export async function POST(req: Request) {
  const form = await req.formData();

  const password = String(form.get("password") ?? "");
  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
    return back(req, "Wrong password", "error");
  }

  const slug = String(form.get("slug") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return back(req, "Choose a photo first", "error");
  }
  if (!file.type.startsWith("image/")) {
    return back(req, "That file is not an image", "error");
  }
  if (file.size > MAX_BYTES) {
    return back(req, "Photo is over 4 MB. Resize it and try again", "error");
  }

  const property = await prisma.property.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!property) {
    return back(req, "Choose a plot", "error");
  }

  // Illustrative photos are labelled automatically, so they never look like the real plot.
  const illustrative = form.get("illustrative") === "on";
  const typedCaption = String(form.get("caption") ?? "").trim();
  const caption = illustrative ? "Illustrative photo" : typedCaption || null;

  const ext = file.type === "image/png" ? "png" : "jpg";
  const path = `${slug}/${Date.now()}.${ext}`;

  const { error } = await supabaseAdmin.storage
    .from(PHOTO_BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });
  if (error) {
    return back(req, error.message, "error");
  }

  const { data } = supabaseAdmin.storage.from(PHOTO_BUCKET).getPublicUrl(path);
  const existing = await prisma.propertyImage.count({
    where: { propertyId: property.id },
  });

  await prisma.propertyImage.create({
    data: {
      url: data.publicUrl,
      caption,
      sortOrder: existing,
      propertyId: property.id,
    },
  });

  return back(req, "Photo added", "ok");
}