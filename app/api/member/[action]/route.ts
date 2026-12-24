import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  MEMBER_COOKIE,
  endSession,
  getMember,
  hashPassword,
  normalizeEmail,
  normalizePhone,
  safeNext,
  startSession,
  verifyPassword,
} from "@/lib/member";

export const runtime = "nodejs";

const json = (body: object, status = 200) => NextResponse.json(body, { status });

// Refuse requests that were sent from another website
function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // not a browser request
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function withSession(res: NextResponse, token: string, maxAge: number) {
  res.cookies.set(MEMBER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
  return res;
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ action: string }> }
) {
  if (!sameOrigin(req)) return json({ error: "Request not allowed" }, 403);

  const { action } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }

  // ---------------------------------------------------------------- register
  if (action === "register") {
    const name = String(body.name ?? "").trim();
    const email = normalizeEmail(String(body.email ?? ""));
    const phoneKey = normalizePhone(String(body.phone ?? ""));
    const password = String(body.password ?? "");

    if (name.length < 2 || name.length > 80) return json({ error: "Please enter your full name" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      return json({ error: "Please enter a valid email address" }, 400);
    }
    if (!phoneKey) return json({ error: "Please enter a valid phone number" }, 400);
    if (password.length < 8) return json({ error: "Your password must have at least 8 characters" }, 400);
    if (password.length > 100) return json({ error: "Your password is too long" }, 400);

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { phoneKey }] },
    });

    if (existing?.passwordHash) {
      return json(
        { error: "An account already exists with these details. Please sign in instead." },
        409
      );
    }

    const passwordHash = await hashPassword(password);
    let user;

    if (existing) {
      // An earlier guest submission used this email. Claim it only if the phone number matches too,
      // so nobody can take over someone else's record with just an email address.
      const earlierPhone = existing.phone ? normalizePhone(existing.phone) : null;
      if (existing.email !== email || (earlierPhone && earlierPhone !== phoneKey)) {
        return json(
          {
            error:
              "These details do not match an earlier submission. Use the same phone number you gave before, or contact us.",
          },
          409
        );
      }
      user = await prisma.user.update({
        where: { id: existing.id },
        data: { name, phone: `+${phoneKey}`, phoneKey, passwordHash, lastLoginAt: new Date() },
      });
    } else {
      try {
        user = await prisma.user.create({
          data: {
            name,
            email,
            phone: `+${phoneKey}`,
            phoneKey,
            passwordHash,
            role: "BUYER",
            lastLoginAt: new Date(),
          },
        });
      } catch {
        // Two people registering at the very same moment with the same details
        return json({ error: "An account already exists with these details." }, 409);
      }
    }

    const { token, maxAge } = await startSession(user.id);
    return withSession(
      json({ ok: true, next: safeNext(body.next), onboarded: false }),
      token,
      maxAge
    );
  }

  // ------------------------------------------------------------------- login
  if (action === "login") {
    const email = normalizeEmail(String(body.email ?? ""));
    const password = String(body.password ?? "");
    const wrong = () => json({ error: "Wrong email or password" }, 401);

    if (!email || !password) return wrong();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      await hashPassword(password); // same waiting time, so nobody can tell if the email exists
      return wrong();
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return json({ error: "Too many wrong attempts. Please try again in 15 minutes." }, 429);
    }

    if (!(await verifyPassword(password, user.passwordHash))) {
      const failures = user.failedLogins + 1;
      await prisma.user.update({
        where: { id: user.id },
        data:
          failures >= 5
            ? { failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60 * 1000) }
            : { failedLogins: failures },
      });
      return wrong();
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    const { token, maxAge } = await startSession(user.id);
    return withSession(
      json({ ok: true, next: safeNext(body.next), onboarded: user.onboardedAt !== null }),
      token,
      maxAge
    );
  }

  // ------------------------------------------------------------------ logout
  if (action === "logout") {
    const jar = await cookies();
    const token = jar.get(MEMBER_COOKIE)?.value;
    if (token) await endSession(token);
    const res = json({ ok: true });
    res.cookies.set(MEMBER_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }

  // ------------------------------------------------- buying or selling choice
  if (action === "preferences") {
    const member = await getMember();
    if (!member) return json({ error: "Please sign in" }, 401);

    const wantsToBuy = body.wantsToBuy === true;
    const wantsToSell = body.wantsToSell === true;
    if (!wantsToBuy && !wantsToSell) return json({ error: "Please choose at least one option" }, 400);

    await prisma.user.update({
      where: { id: member.id },
      data: {
        wantsToBuy,
        wantsToSell,
        ...(member.onboarded ? {} : { onboardedAt: new Date() }),
      },
    });
    return json({ ok: true });
  }

  return json({ error: "Not found" }, 404);
}