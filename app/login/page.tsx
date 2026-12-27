import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getMember, safeNext } from "@/lib/member";
import { SITE_NAME } from "@/lib/format";

export const metadata: Metadata = {
  title: `Sign in | ${SITE_NAME}`,
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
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
        Sign in
      </h1>
      <p className="mt-3 text-muted">
        {target.includes("/book")
          ? "Sign in to book your visit. If you are new, create an account first. It takes a minute."
          : "Welcome back."}
      </p>
      <div className="mt-6">
        <AuthForm mode="login" next={target} />
      </div>
    </div>
  );
}