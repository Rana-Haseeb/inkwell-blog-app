"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { postTargetSchema } from "@/lib/validations/post";
import { createNotification, removeNotification } from "@/lib/notifications";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

// ---------------------------------------------------------------------------
// toggleLike
// ---------------------------------------------------------------------------

export async function toggleLike(
  input: unknown,
): Promise<ActionResult<{ liked: boolean; likeCount: number }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to like a post.");
  }

  if (!checkRateLimit(`like:${user.id}`, RATE_LIMITS.like).success) {
    return fail("You're doing that too quickly. Please slow down.");
  }

  // Guard against an orphaned session whose user row no longer exists.
  const accountExists = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true },
  });
  if (!accountExists) {
    return fail("Your session is no longer valid. Please sign out and sign in again.");
  }

  const parsed = postTargetSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { postId } = parsed.data;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true },
  });
  if (!post) {
    return fail("Post not found.");
  }

  // Read-then-write inside a single interactive transaction so the toggle
  // decision and the resulting count stay consistent.
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.like.findUnique({
      where: { userId_postId: { userId: user.id, postId } },
      select: { id: true },
    });

    if (existing) {
      await tx.like.delete({ where: { id: existing.id } });
    } else {
      await tx.like.create({ data: { userId: user.id, postId } });
    }

    const likeCount = await tx.like.count({ where: { postId } });
    return { liked: !existing, likeCount };
  });

  // Notify the author on a new like; retract the notification on un-like.
  if (result.liked) {
    await createNotification({
      type: "LIKE",
      recipientId: post.authorId,
      actorId: user.id,
      postId,
    });
  } else {
    await removeNotification({
      type: "LIKE",
      recipientId: post.authorId,
      actorId: user.id,
      postId,
    });
  }

  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);

  return ok(result);
}

// ---------------------------------------------------------------------------
// toggleBookmark
// ---------------------------------------------------------------------------

export async function toggleBookmark(
  input: unknown,
): Promise<ActionResult<{ bookmarked: boolean; bookmarkCount: number }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to bookmark a post.");
  }

  // Guard against an orphaned session whose user row no longer exists.
  const accountExists = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true },
  });
  if (!accountExists) {
    return fail("Your session is no longer valid. Please sign out and sign in again.");
  }

  const parsed = postTargetSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { postId } = parsed.data;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true },
  });
  if (!post) {
    return fail("Post not found.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.bookmark.findUnique({
      where: { userId_postId: { userId: user.id, postId } },
      select: { id: true },
    });

    if (existing) {
      await tx.bookmark.delete({ where: { id: existing.id } });
    } else {
      await tx.bookmark.create({ data: { userId: user.id, postId } });
    }

    const bookmarkCount = await tx.bookmark.count({ where: { postId } });
    return { bookmarked: !existing, bookmarkCount };
  });

  revalidatePath("/");
  revalidatePath("/dashboard");

  return ok(result);
}
