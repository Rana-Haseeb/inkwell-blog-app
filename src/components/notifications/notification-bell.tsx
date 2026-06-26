"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Heart, MessageSquare, Reply, UserPlus } from "lucide-react";

import type { NotificationDTO, NotificationType } from "@/lib/dto";
import {
  getNotifications,
  markAllNotificationsRead,
} from "@/actions/notifications";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const TYPE_META: Record<
  NotificationType,
  { icon: React.ComponentType<{ className?: string }>; verb: string }
> = {
  LIKE: { icon: Heart, verb: "liked your post" },
  COMMENT: { icon: MessageSquare, verb: "commented on your post" },
  REPLY: { icon: Reply, verb: "replied to your comment" },
  FOLLOW: { icon: UserPlus, verb: "started following you" },
};

function hrefFor(n: NotificationDTO): string {
  if (n.type === "FOLLOW") return `/author/${n.actor.id}`;
  return n.post ? `/blog/${n.post.slug}` : "/blog";
}

function initialsFor(name: string | null): string {
  return (name ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function NotificationBell() {
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const res = await getNotifications();
    if (res.success) {
      setItems(res.data.items);
      setUnread(res.data.unreadCount);
    }
    setLoaded(true);
  }, []);

  // Initial fetch for the badge.
  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleOpenChange(open: boolean) {
    if (!open) return;
    await refresh();
    if (unread > 0) {
      await markAllNotificationsRead();
      setUnread(0);
      // Reflect the read state locally without a second round-trip.
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  }

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative rounded-full"
            aria-label={
              unread > 0 ? `${unread} unread notifications` : "Notifications"
            }
          />
        }
      >
        <Bell className="size-4" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">Notifications</span>
          {items.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {items.length} recent
            </span>
          ) : null}
        </div>

        <div className="max-h-96 overflow-y-auto py-1">
          {!loaded ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Loading…
            </p>
          ) : items.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <Bell className="mx-auto mb-2 size-6 text-muted-foreground" />
              <p className="text-sm font-medium">No notifications yet</p>
              <p className="text-xs text-muted-foreground">
                Likes, comments, and follows will show up here.
              </p>
            </div>
          ) : (
            items.map((n) => {
              const meta = TYPE_META[n.type];
              const Icon = meta.icon;
              return (
                <DropdownMenuItem
                  key={n.id}
                  render={<Link href={hrefFor(n)} />}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 px-3 py-2.5",
                    !n.read && "bg-primary/5",
                  )}
                >
                  <div className="relative shrink-0">
                    <Avatar className="size-8">
                      {n.actor.image ? (
                        <AvatarImage
                          src={n.actor.image}
                          alt={n.actor.name ?? "User"}
                        />
                      ) : null}
                      <AvatarFallback className="text-xs">
                        {initialsFor(n.actor.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-background">
                      <Icon className="size-3 text-primary" />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug">
                      <span className="font-medium">
                        {n.actor.name ?? "Someone"}
                      </span>{" "}
                      <span className="text-muted-foreground">{meta.verb}</span>
                    </p>
                    {n.post ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {n.post.title}
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>

                  {!n.read ? (
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  ) : null}
                </DropdownMenuItem>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
