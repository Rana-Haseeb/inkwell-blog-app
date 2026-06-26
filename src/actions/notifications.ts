"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { notificationIdSchema } from "@/lib/validations/post";
import type { NotificationDTO } from "@/lib/dto";

const MAX_NOTIFICATIONS = 20;

/** Fetch the current user's most recent notifications. */
export async function getNotifications(): Promise<
  ActionResult<{ items: NotificationDTO[]; unreadCount: number }>
> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in.");

  const [rows, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { recipientId: user.id },
      orderBy: { createdAt: "desc" },
      take: MAX_NOTIFICATIONS,
      select: {
        id: true,
        type: true,
        read: true,
        createdAt: true,
        actor: { select: { id: true, name: true, image: true } },
        post: { select: { slug: true, title: true } },
      },
    }),
    prisma.notification.count({
      where: { recipientId: user.id, read: false },
    }),
  ]);

  const items: NotificationDTO[] = rows.map((n) => ({
    id: n.id,
    type: n.type,
    read: n.read,
    createdAt: n.createdAt,
    actor: n.actor,
    post: n.post,
  }));

  return ok({ items, unreadCount });
}

/** Lightweight unread-count fetch for the bell badge. */
export async function getUnreadNotificationCount(): Promise<
  ActionResult<{ count: number }>
> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in.");

  const count = await prisma.notification.count({
    where: { recipientId: user.id, read: false },
  });
  return ok({ count });
}

/** Mark every notification for the current user as read. */
export async function markAllNotificationsRead(): Promise<
  ActionResult<undefined>
> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in.");

  await prisma.notification.updateMany({
    where: { recipientId: user.id, read: false },
    data: { read: true },
  });
  return ok(undefined);
}

/** Mark a single notification as read (scoped to the owner). */
export async function markNotificationRead(
  input: unknown,
): Promise<ActionResult<undefined>> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in.");

  const parsed = notificationIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  await prisma.notification.updateMany({
    where: { id: parsed.data.id, recipientId: user.id },
    data: { read: true },
  });
  return ok(undefined);
}
