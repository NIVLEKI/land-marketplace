import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAdmin())) redirect("/admin/login");

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-40 bg-ink text-cream">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <Link
              href="/admin"
              className="font-[family-name:var(--font-display)] text-lg font-bold text-cream"
            >
              Admin
            </Link>
            <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-cream">
              <Link href="/admin" className="py-1 hover:text-glow">
                Plots
              </Link>
              <Link href="/admin/requests" className="py-1 hover:text-glow">
                Requests
              </Link>
              <Link href="/admin/fees" className="py-1 hover:text-glow">
                Fees
              </Link>
              <Link href="/admin/quotes" className="py-1 hover:text-glow">
                Quotes
              </Link>
              <Link href="/admin/properties/new" className="py-1 hover:text-glow">
                New plot
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-5 text-sm">
            <Link href="/" target="_blank" className="hover:text-glow">
              View site
            </Link>
            <form action="/api/admin/logout" method="post">
              <button type="submit" className="underline underline-offset-4 hover:text-glow">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pb-16 pt-8">{children}</div>
    </div>
  );
}