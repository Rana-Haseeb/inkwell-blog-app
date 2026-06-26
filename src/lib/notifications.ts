import { prisma } from "@/lib/prisma";
import type { NotificationType } from "@/generated/prisma/client";

/**
 * Create an in-app notification. No-ops when the actor is the recipient (you
 * never get notified about your own actions). Best-effort: failures are
 * swallowed so a notification write never breaks the primary action.
 */
export async function createNotification(params: {
  type: NotificationType;
  recipientId: string;
  actorId: string;
  postId?: string | null;
  commentId?: string | null;
}): Promise<void> {
  if (params.recipientId === params.actorId) return;

  try {
    await prisma.notification.create({
      data: {
        type: params.type,
        recipientId: params.recipientId,
        actorId: params.actorId,
        postId: params.postId ?? null,
        commentId: params.commentId ?? null,
      },
    });
  } catch {
    // Notifications are non-critical — don't fail the underlying action.
  }
}

/**
 * Remove a notification matching the given criteria (used to retract a LIKE
 * notification when a user un-likes a post). Best-effort.
 */
export async function removeNotification(params: {
  type: NotificationType;
  recipientId: string;
  actorId: string;
  postId?: string | null;
}): Promise<void> {
  try {
    await prisma.notification.deleteMany({
      where: {
        type: params.type,
        recipientId: params.recipientId,
        actorId: params.actorId,
        postId: params.postId ?? undefined,
      },
    });
  } catch {
    // ignore
  }
}
