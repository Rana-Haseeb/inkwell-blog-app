import Link from "next/link";
import { redirect } from "next/navigation";
import { PenLine, ShieldCheck } from "lucide-react";

import { getCurrentUser } from "@/lib/auth-helpers";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  // Authoritative role gate (Node runtime). Middleware already required a
  // session; here we enforce the ADMIN role.
  if (!user) redirect("/login?callbackUrl=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/blog" className="flex items-center gap-2 font-semibold">
            <PenLine className="size-5 text-primary" />
            <span>Inkwell</span>
            <span className="hidden items-center gap-1 text-sm font-normal text-muted-foreground sm:inline-flex">
              / Admin
            </span>
          </Link>
          <Button render={<Link href="/dashboard" />} variant="outline" size="sm">
            Exit admin
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="mb-6 flex items-center gap-2">
          <ShieldCheck className="size-6 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        </div>
        <AdminNav />
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
