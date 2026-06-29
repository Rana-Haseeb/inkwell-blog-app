"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import {
  ActionResult,
  fail,
  failFromZod,
  ok,
} from "@/lib/action-result";
import {
  createPostSchema,
  deletePostSchema,
  infinitePostsSchema,
  postTargetSchema,
  setPublishedSchema,
  updatePostSchema,
} from "@/lib/validations/post";
import {
  estimateReadTime,
  extractPlainText,
  normalizeTags,
  slugify,
} from "@/lib/utils/content";
import type { Prisma } from "@/generated/prisma/client";
import type { PaginatedPostsDTO, PostListItemDTO } from "@/lib/dto";

/**
 * Build a slug that is unique across the `Post` table. Falls back to numeric
 * suffixes (`-2`, `-3`, …) and finally a random suffix to guarantee uniqueness
 * without an unbounded loop.
 */
async function generateUniqueSlug(
  title: string,
  excludePostId?: string,
): Promise<string> {
  const base = slugify(title);
  let candidate = base;

  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const existing = await prisma.post.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || existing.id === excludePostId) {
      return candidate;
    }

    candidate = `${base}-${attempt + 1}`;
  }

  // Extremely unlikely after 6 collisions — append a random suffix.
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Build a Prisma `connectOrCreate` payload from raw tag names. */
function tagConnectOrCreate(rawTags: string[]) {
  return normalizeTags(rawTags).map(({ name, slug }) => ({
    where: { slug },
    create: { name, slug },
  }));
}

// ---------------------------------------------------------------------------
// createPost
// ---------------------------------------------------------------------------

export async function createPost(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to create a post.");
  }

  // The session JWT can outlive its user row (e.g. after a database reseed),
  // which would otherwise surface as a raw foreign-key error on `authorId`.
  const accountExists = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true },
  });
  if (!accountExists) {
    return fail("Your session is no longer valid. Please sign out and sign in again.");
  }

  const parsed = createPostSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { title, content, summary, coverImage, published, tags } = parsed.data;

  const slug = await generateUniqueSlug(title);
  const readTime = estimateReadTime(extractPlainText(content));

  const post = await prisma.post.create({
    data: {
      title,
      slug,
      // TipTap document is persisted as JSON-encoded text.
      content: JSON.stringify(content),
      summary: summary ?? null,
      coverImage: coverImage ?? null,
      published,
      readTime,
      authorId: user.id,
      tags: { connectOrCreate: tagConnectOrCreate(tags) },
    },
    select: { id: true, slug: true },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath(`/posts/${post.slug}`);

  return ok(post);
}

// ---------------------------------------------------------------------------
// updatePost
// ---------------------------------------------------------------------------

export async function updatePost(
  input: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to edit a post.");
  }

  const parsed = updatePostSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { id, title, content, summary, coverImage, published, tags } =
    parsed.data;

  const existing = await prisma.post.findUnique({
    where: { id },
    select: { id: true, authorId: true, title: true },
  });

  if (!existing) {
    return fail("Post not found.");
  }

  const isOwner = existing.authorId === user.id;
  const isAdmin = user.role === "ADMIN";
  if (!isOwner && !isAdmin) {
    return fail("You are not allowed to edit this post.");
  }

  // Only touch the fields that were actually provided.
  const data: Prisma.PostUpdateInput = {};

  if (title !== undefined && title !== existing.title) {
    data.title = title;
    data.slug = await generateUniqueSlug(title, id);
  }

  if (content !== undefined) {
    data.content = JSON.stringify(content);
    data.readTime = estimateReadTime(extractPlainText(content));
  }

  if (summary !== undefined) data.summary = summary;
  if (coverImage !== undefined) data.coverImage = coverImage;
  if (published !== undefined) data.published = published;
  // Replace the full tag set when tags are provided.
  if (tags !== undefined) {
    data.tags = { set: [], connectOrCreate: tagConnectOrCreate(tags) };
  }

  const updated = await prisma.post.update({
    where: { id },
    data,
    select: { id: true, slug: true },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath(`/posts/${updated.slug}`);

  return ok(updated);
}

// ---------------------------------------------------------------------------
// deletePost
// ---------------------------------------------------------------------------

export async function deletePost(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in to delete a post.");
  }

  const parsed = deletePostSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const post = await prisma.post.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, authorId: true },
  });

  if (!post) {
    return fail("Post not found.");
  }

  // Only the original author or an ADMIN may delete.
  if (post.authorId !== user.id && user.role !== "ADMIN") {
    return fail("You are not allowed to delete this post.");
  }

  // Explicitly clean up engagement records and comments in a single atomic
  // transaction. (The schema also cascades, but being explicit documents intent
  // and keeps the cleanup deterministic.)
  await prisma.$transaction([
    prisma.like.deleteMany({ where: { postId: post.id } }),
    prisma.bookmark.deleteMany({ where: { postId: post.id } }),
    prisma.comment.deleteMany({ where: { postId: post.id } }),
    prisma.post.delete({ where: { id: post.id } }),
  ]);

  revalidatePath("/");
  revalidatePath("/dashboard");

  return ok({ id: post.id });
}

// ---------------------------------------------------------------------------
// setPostPublished (dashboard publish toggle)
// ---------------------------------------------------------------------------

export async function setPostPublished(
  input: unknown,
): Promise<ActionResult<{ id: string; published: boolean }>> {
  const user = await getCurrentUser();
  if (!user) {
    return fail("You must be signed in.");
  }

  const parsed = setPublishedSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { id, published } = parsed.data;

  const existing = await prisma.post.findUnique({
    where: { id },
    select: { id: true, authorId: true, slug: true },
  });

  if (!existing) {
    return fail("Post not found.");
  }

  if (existing.authorId !== user.id && user.role !== "ADMIN") {
    return fail("You are not allowed to update this post.");
  }

  await prisma.post.update({ where: { id }, data: { published } });

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath(`/posts/${existing.slug}`);

  return ok({ id, published });
}

// ---------------------------------------------------------------------------
// incrementPostView (public — anonymous views count too)
// ---------------------------------------------------------------------------

export async function incrementPostView(
  input: unknown,
): Promise<ActionResult<{ viewCount: number }>> {
  const parsed = postTargetSchema.safeParse(input);
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  try {
    // Bump the denormalized counter and log a timestamped event for analytics
    // in one atomic round-trip.
    const [post] = await prisma.$transaction([
      prisma.post.update({
        where: { id: parsed.data.postId },
        data: { viewCount: { increment: 1 } },
        select: { viewCount: true },
      }),
      prisma.postView.create({ data: { postId: parsed.data.postId } }),
    ]);
    return ok({ viewCount: post.viewCount });
  } catch {
    return fail("Post not found.");
  }
}

// ---------------------------------------------------------------------------
// getInfinitePosts
// ---------------------------------------------------------------------------

export async function getInfinitePosts(
  input?: unknown,
): Promise<ActionResult<PaginatedPostsDTO>> {
  const parsed = infinitePostsSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return failFromZod(parsed.error);
  }

  const { cursor, limit, authorId, tagSlug, q, followingFeed, publishedOnly } =
    parsed.data;

  const viewer = await getCurrentUser();
  // Empty string matches no userId, so guests simply get empty like/bookmark
  // arrays while keeping the select shape (and types) static.
  const viewerId = viewer?.id ?? "";

  // The "Following" feed requires a signed-in viewer; guests see nothing.
  if (followingFeed && !viewer) {
    return ok({ items: [], nextCursor: null, hasMore: false });
  }

  const rows = await prisma.post.findMany({
    where: {
      ...(publishedOnly ? { published: true } : {}),
      ...(authorId ? { authorId } : {}),
      ...(tagSlug ? { tags: { some: { slug: tagSlug } } } : {}),
      ...(followingFeed && viewer
        ? { author: { followers: { some: { followerId: viewer.id } } } }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { summary: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    // Fetch one extra row to know whether another page exists.
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      coverImage: true,
      published: true,
      viewCount: true,
      readTime: true,
      createdAt: true,
      updatedAt: true,
      author: { select: { id: true, name: true, image: true } },
      tags: { select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } },
      _count: { select: { likes: true, bookmarks: true, comments: true } },
      likes: { where: { userId: viewerId }, select: { id: true }, take: 1 },
      bookmarks: { where: { userId: viewerId }, select: { id: true }, take: 1 },
    },
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  const items: PostListItemDTO[] = page.map((post) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    coverImage: post.coverImage,
    published: post.published,
    viewCount: post.viewCount,
    readTime: post.readTime,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    author: post.author,
    tags: post.tags,
    counts: {
      likes: post._count.likes,
      bookmarks: post._count.bookmarks,
      comments: post._count.comments,
    },
    likedByMe: post.likes.length > 0,
    bookmarkedByMe: post.bookmarks.length > 0,
  }));

  const nextCursor = hasMore ? page[page.length - 1].id : null;

  return ok({ items, nextCursor, hasMore });
}
