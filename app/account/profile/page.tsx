import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMember, hashPassword, normalizePhone, verifyPassword } from "@/lib/member";

export const dynamic = "force-dynamic";

const field =
  "mt-1.5 w-full rounded-xl border border-line bg-cream px-3.5 py-3 text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25";

export default async function AccountProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { ok, error } = await searchParams;

  const member = await getMember();
  if (!member) redirect("/login?next=/account/profile");

  const done = (message: string) => redirect(`/account/profile?ok=${encodeURIComponent(message)}`);
  const fail = (message: string) => redirect(`/account/profile?error=${encodeURIComponent(message)}`);

  async function savePreferences(form: FormData) {
    "use server";
    const current = await getMember();
    if (!current) redirect("/login?next=/account/profile");

    const wantsToBuy = form.get("wantsToBuy") === "on";
    const wantsToSell = form.get("wantsToSell") === "on";
    if (!wantsToBuy && !wantsToSell) return fail("Please choose buying, selling or both");

    await prisma.user.update({
      where: { id: current.id },
      data: {
        wantsToBuy,
        wantsToSell,
        ...(current.onboarded ? {} : { onboardedAt: new Date() }),
      },
    });
    return done("Your choice was saved");
  }

  async function saveDetails(form: FormData) {
    "use server";
    const current = await getMember();
    if (!current) redirect("/login?next=/account/profile");

    const name = String(form.get("name") ?? "").trim();
    const phoneKey = normalizePhone(String(form.get("phone") ?? ""));
    if (name.length < 2 || name.length > 80) return fail("Please enter your full name");
    if (!phoneKey) return fail("Please enter a valid phone number");

    const taken = await prisma.user.findFirst({
      where: { phoneKey, NOT: { id: current.id } },
      select: { id: true },
    });
    if (taken) return fail("That phone number is already registered to another account");

    await prisma.user.update({
      where: { id: current.id },
      data: { name, phone: `+${phoneKey}`, phoneKey },
    });
    return done("Your details were saved");
  }

  async function changePassword(form: FormData) {
    "use server";
    const current = await getMember();
    if (!current) redirect("/login?next=/account/profile");

    const oldPassword = String(form.get("oldPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (newPassword.length < 8) return fail("Your new password must have at least 8 characters");
    if (newPassword.length > 100) return fail("Your new password is too long");
    if (newPassword !== confirm) return fail("The two new passwords do not match");

    const user = await prisma.user.findUnique({
      where: { id: current.id },
      select: { passwordHash: true },
    });
    if (!user?.passwordHash || !(await verifyPassword(oldPassword, user.passwordHash))) {
      return fail("Your current password is not correct");
    }

    await prisma.user.update({
      where: { id: current.id },
      data: { passwordHash: await hashPassword(newPassword) },
    });
    return done("Your password was changed");
  }

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold">Profile</h2>

      {ok && <p className="rounded-xl bg-forest px-4 py-3 text-cream">{ok}</p>}
      {error && (
        <p role="alert" className="rounded-xl bg-ink px-4 py-3 text-cream">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-line bg-sand p-5">
        <h3 className="font-semibold text-ink">What would you like to do?</h3>
        <p className="mt-1 text-sm text-muted">One account does both. Change this any time.</p>
        <form action={savePreferences} className="mt-4 space-y-3">
          <label className="flex items-center gap-3 text-ink">
            <input type="checkbox" name="wantsToBuy" defaultChecked={member.wantsToBuy} className="h-4 w-4" />
            I want to buy land
          </label>
          <label className="flex items-center gap-3 text-ink">
            <input type="checkbox" name="wantsToSell" defaultChecked={member.wantsToSell} className="h-4 w-4" />
            I want to sell land
          </label>
          <button
            type="submit"
            className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep"
          >
            Save choice
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-sand p-5">
        <h3 className="font-semibold text-ink">Your details</h3>
        <form action={saveDetails} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-ink">
            Full name
            <input name="name" required defaultValue={member.name} className={field} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Phone number
            <input name="phone" required defaultValue={member.phone ?? ""} className={field} />
          </label>
          <div className="text-sm sm:col-span-2">
            <p className="font-semibold text-ink">Email</p>
            <p className="mt-1.5 text-muted">
              {member.email}. To change your email address, please contact us.
            </p>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep sm:col-span-2 sm:justify-self-start"
          >
            Save details
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-sand p-5">
        <h3 className="font-semibold text-ink">Change password</h3>
        <form action={changePassword} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-ink sm:col-span-2">
            Current password
            <input name="oldPassword" type="password" required autoComplete="current-password" className={field} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            New password
            <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" className={field} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Repeat new password
            <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={field} />
          </label>
          <button
            type="submit"
            className="rounded-xl bg-forest px-5 py-2.5 font-semibold text-cream hover:bg-deep sm:col-span-2 sm:justify-self-start"
          >
            Change password
          </button>
        </form>
      </section>
    </div>
  );
}