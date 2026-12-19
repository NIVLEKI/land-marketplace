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
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8">
      <div className="flex items-center justify-between border-b border-[#E0D9C5] pb-4">
        <nav className="flex gap-5 text-sm font-medium">
          <Link href="/admin" className="hover:text-[#1B4D2E]">Dashboard</Link>
          <Link href="/admin/properties/new" className="hover:text-[#1B4D2E]">New plot</Link>
        </nav>
        <form action="/api/admin/logout" method="post">
          <button type="submit" className="text-sm underline">Log out</button>
        </form>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}