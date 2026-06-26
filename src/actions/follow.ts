"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { followTargetSchema } from "@/lib/validations/post";
import { createNotification, removeNotification } from "@/lib/notifications";

/**
 * Follow or unfollow a user. Idempotent per direction — calling it toggles the
 * current state. Creates a FOLLOW notification for the target on follow.
 */
export async function toggleFollow(
  input: unknown,
): Promise<ActionResult<{ following: boolean; followerCount: number }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to follow authors.");
  }

  const parsed = followTargetSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const targetId = parsed.data.userId;

  if (targetId === user.id) {
    return fail("You can't follow yourself.");
  }

  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true },
  });
  if (!target) {
    return fail("User not found.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: targetId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      await tx.follow.delete({ where: { id: existing.id } });
    } else {
      await tx.follow.create({
        data: { followerId: user.id, followingId: targetId },
      });
    }

    const followerCount = await tx.follow.count({
      where: { followingId: targetId },
    });
    return { following: !existing, followerCount };
  });

  if (result.following) {
    await createNotification({
      type: "FOLLOW",
      recipientId: targetId,
      actorId: user.id,
    });
  } else {
    await removeNotification({
      type: "FOLLOW",
      recipientId: targetId,
      actorId: user.id,
    });
  }

  revalidatePath(`/author/${targetId}`);
  revalidatePath("/blog");

  return ok(result);
}
