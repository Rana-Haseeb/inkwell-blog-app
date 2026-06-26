"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { createCommentSchema } from "@/lib/validations/post";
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
    select: { id: true, slug: true },
  });
  if (!post) {
    return fail("Post not found.");
  }

  // For replies, the parent must exist and belong to the same post — this
  // prevents threading a reply onto a comment from a different post.
  if (parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: parentId },
      select: { id: true, postId: true },
    });

    if (!parent) {
      return fail("The comment you're replying to no longer exists.");
    }
    if (parent.postId !== postId) {
      return fail("Reply does not belong to this post.");
    }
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
