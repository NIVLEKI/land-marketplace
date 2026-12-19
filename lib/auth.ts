import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export const SESSION_COOKIE = "admin_session";

// The session value is a signature made from ADMIN_PASSWORD.
// If you change the password, every existing login stops working.
function sign(): string {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) throw new Error("ADMIN_PASSWORD is not set");
  return createHmac("sha256", secret).update("admin-session-v1").digest("hex");
}

export function sessionToken(): string {
  return sign();
}

export async function isAdmin(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD) return false;
  const jar = await cookies();
  const value = jar.get(SESSION_COOKIE)?.value;
  if (!value) return false;
  const expected = Buffer.from(sign());
  const given = Buffer.from(value);
  return given.length === expected.length && timingSafeEqual(given, expected);
}