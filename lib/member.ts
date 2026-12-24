import { cache } from "react";
import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { prisma } from "@/lib/prisma";

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: Buffer,
  keylen: number
) => Promise<Buffer>;

export const MEMBER_COOKIE = "member_session";
export const SESSION_DAYS = 30;

// ---------- passwords (stored as a one-way hash, never in readable form) ----------

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ---------- the same person is always recognised the same way ----------

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

// One standard form for a phone number, so 0712 345 678 and +254712345678 are the same.
// Returns digits only, for example 254712345678, or null if it is not a valid number.
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/[^0-9]/g, "");

  // Numbers from outside Kenya, written with a country code
  if (trimmed.startsWith("+") && !digits.startsWith("254")) {
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  }

  // Kenyan mobile numbers: 07XX XXX XXX and 01XX XXX XXX
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

// Only allow redirects to pages on this site
export function safeNext(input: unknown, fallback = "/"): string {
  const value = typeof input === "string" ? input : "";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value.slice(0, 300);
}

// ---------- sessions (only a hash of the cookie value is stored) ----------

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return { token, maxAge: SESSION_DAYS * 24 * 60 * 60 };
}

export async function endSession(token: string) {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

// The logged-in member for this request, or null. Looked up once per request.
export const getMember = cache(async () => {
  const jar = await cookies();
  const token = jar.get(MEMBER_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;

  const u = session.user;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    wantsToBuy: u.wantsToBuy,
    wantsToSell: u.wantsToSell,
    onboarded: u.onboardedAt !== null,
  };
});

export type Member = NonNullable<Awaited<ReturnType<typeof getMember>>>;