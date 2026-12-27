import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getMember, safeNext } from "@/lib/member";
import { SITE_NAME } from "@/lib/format";

export const metadata: Metadata = {
  title: `Create an account | ${SITE_NAME}`,
};

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNext(next, "/account");

  const member = await getMember();
  if (member) redirect(target);

  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
        Create your account
      </h1>
      <p className="mt-3 text-muted">
        One account to buy and to sell. Follow your visits, quotes and payments
        in one place.
      </p>
      <div className="mt-6">
        <AuthForm mode="register" next={target} />
      </div>
    </div>
  );
}