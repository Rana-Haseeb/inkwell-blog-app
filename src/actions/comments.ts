"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import {
  createCommentSchema,
  updateCommentSchema,
  deleteCommentSchema,
} from "@/lib/validations/post";
import { createNotification } from "@/lib/notifications";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import type { CommentDTO } from "@/lib/dto";

/**
 * Create a comment. Passing `parentId` creates a threaded reply via the
 * `Comment` self-relation; omitting it creates a top-level comment.
 */
export async function createComment(
  input: unknown,
): Promise<ActionResult<CommentDTO>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to comment.");
  }

  if (!checkRateLimit(`comment:${user.id}`, RATE_LIMITS.comment).success) {
    return fail("You're commenting too fast. Please wait a moment.");
  }

  // Guard against an orphaned session whose user row no longer exists.
  const accountExists = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true },
  });
  if (!accountExists) {
    return fail("Your session is no longer valid. Please sign out and sign in again.");
  }

  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { postId, content, parentId } = parsed.data;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, slug: true, authorId: true },
  });
  if (!post) {
    return fail("Post not found.");
  }

  // For replies, the parent must exist and belong to the same post — this
  // prevents threading a reply onto a comment from a different post.
  let parentAuthorId: string | null = null;
  if (parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: parentId },
      select: { id: true, postId: true, userId: true },
    });

    if (!parent) {
      return fail("The comment you're replying to no longer exists.");
    }
    if (parent.postId !== postId) {
      return fail("Reply does not belong to this post.");
    }
    parentAuthorId = parent.userId;
  }

  const comment = await prisma.comment.create({
    data: {
      content,
      postId,
      userId: user.id,
      parentId: parentId ?? null,
    },
    select: {
      id: true,
      content: true,
      postId: true,
      parentId: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { id: true, name: true, image: true } },
    },
  });

  // Notify: a reply pings the parent comment's author; a top-level comment
  // pings the post's author.
  if (parentId && parentAuthorId) {
    await createNotification({
      type: "REPLY",
      recipientId: parentAuthorId,
      actorId: user.id,
      postId,
      commentId: comment.id,
    });
  } else {
    await createNotification({
      type: "COMMENT",
      recipientId: post.authorId,
      actorId: user.id,
      postId,
      commentId: comment.id,
    });
  }

  revalidatePath(`/posts/${post.slug}`);

  return ok({
    id: comment.id,
    content: comment.content,
    postId: comment.postId,
    parentId: comment.parentId,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    author: comment.user,
  });
}

// ---------------------------------------------------------------------------
// updateComment
// ---------------------------------------------------------------------------

/** Edit an existing comment. Only the comment's author may edit it. */
export async function updateComment(
  input: unknown,
): Promise<ActionResult<CommentDTO>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to edit a comment.");
  }

  const parsed = updateCommentSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { commentId, content } = parsed.data;

  const existing = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { id: true, userId: true, post: { select: { slug: true } } },
  });

  if (!existing) {
    return fail("Comment not found.");
  }
  // Only the original author may edit (editing is not an admin power here).
  if (existing.userId !== user.id) {
    return fail("You can only edit your own comments.");
  }

  const comment = await prisma.comment.update({
    where: { id: commentId },
    data: { content },
    select: {
      id: true,
      content: true,
      postId: true,
      parentId: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { id: true, name: true, image: true } },
    },
  });

  revalidatePath(`/posts/${existing.post.slug}`);

  return ok({
    id: comment.id,
    content: comment.content,
    postId: comment.postId,
    parentId: comment.parentId,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    author: comment.user,
  });
}

// ---------------------------------------------------------------------------
// deleteComment
// ---------------------------------------------------------------------------

/**
 * Delete a comment. Allowed for the comment's author OR an admin (moderation).
 * Replies are removed too via the schema's cascading self-relation.
 */
export async function deleteComment(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in.");
  }

  const parsed = deleteCommentSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const existing = await prisma.comment.findUnique({
    where: { id: parsed.data.commentId },
    select: { id: true, userId: true, post: { select: { slug: true } } },
  });

  if (!existing) {
    return fail("Comment not found.");
  }

  if (existing.userId !== user.id && user.role !== "ADMIN") {
    return fail("You are not allowed to delete this comment.");
  }

  await prisma.comment.delete({ where: { id: existing.id } });

  revalidatePath(`/posts/${existing.post.slug}`);
  revalidatePath("/admin/comments");

  return ok({ id: existing.id });
}
