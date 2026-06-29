"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  BarChart3,
  Bookmark,
  LogOut,
  PenLine,
  PlusCircle,
  ShieldCheck,
  UserPen,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notifications/notification-bell";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DashboardHeaderProps {
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
    role: string;
  };
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const initials = (user.name ?? user.email ?? "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/blog" className="flex items-center gap-2 font-semibold">
          <PenLine className="size-5 text-primary" />
          <span>Inkwell</span>
          <span className="hidden text-sm font-normal text-muted-foreground sm:inline">
            / Dashboard
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <NotificationBell />

          <Button render={<Link href="/dashboard/create" />} size="sm">
            <PlusCircle className="size-4" />
            <span className="hidden sm:inline">New Post</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Account menu"
                />
              }
            >
              <Avatar className="size-8">
                {user.image ? (
                  <AvatarImage src={user.image} alt={user.name ?? "User"} />
                ) : null}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex flex-col">
                <span className="truncate">{user.name ?? "Account"}</span>
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {user.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/dashboard/profile" />}>
                <UserPen className="size-4" />
                Edit Profile
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/dashboard/analytics" />}>
                <BarChart3 className="size-4" />
                Analytics
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/dashboard/bookmarks" />}>
                <Bookmark className="size-4" />
                Bookmarks
              </DropdownMenuItem>
              {user.role === "ADMIN" ? (
                <DropdownMenuItem render={<Link href="/admin" />}>
                  <ShieldCheck className="size-4" />
                  Admin
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => void signOut({ callbackUrl: "/" })}
              >
                <LogOut className="size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
