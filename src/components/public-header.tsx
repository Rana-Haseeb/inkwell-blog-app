import Link from "next/link";
import { PenLine } from "lucide-react";

import { getCurrentUser } from "@/lib/auth-helpers";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchBar } from "@/components/blog/search-bar";
import { NotificationBell } from "@/components/notifications/notification-bell";

/** Shared public site header used by the blog feed and author profile pages. */
export async function PublicHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/blog" className="flex shrink-0 items-center gap-2 font-semibold">
          <PenLine className="size-5 text-primary" />
          <span className="hidden sm:inline">Inkwell</span>
        </Link>

        <SearchBar className="w-full max-w-xs" />

        <nav className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {user ? <NotificationBell /> : null}
          {user ? (
            <Button render={<Link href="/dashboard" />} size="sm">
              Dashboard
            </Button>
          ) : (
            <Button render={<Link href="/login" />} variant="outline" size="sm">
              Sign in
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
