import { z } from "zod";

/**
 * Structural validation of a TipTap document. We don't deep-validate every
 * node type, but we guarantee the top-level shape (`{ type: "doc", content: [] }`)
 * so we never persist malformed editor state.
 */
export const tiptapDocSchema = z.object({
  type: z.literal("doc"),
  content: z.array(z.any()).default([]),
});

/** Treat empty strings / nulls as "not provided". */
const optionalUrl = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.url("Must be a valid URL").optional(),
);

const optionalSummary = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.string().trim().max(500, "Summary must be at most 500 characters").optional(),
);

/** A list of free-form tag names, capped at 8. */
const tagsField = z
  .array(z.string().trim().min(1).max(30))
  .max(8, "You can add at most 8 tags")
  .default([]);

export const createPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must be at most 200 characters"),
  content: tiptapDocSchema,
  summary: optionalSummary,
  coverImage: optionalUrl,
  tags: tagsField,
  published: z.boolean().default(false),
});

export const updatePostSchema = z.object({
  id: z.string().min(1, "Post id is required"),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must be at most 200 characters")
    .optional(),
  content: tiptapDocSchema.optional(),
  summary: optionalSummary,
  coverImage: optionalUrl,
  tags: tagsField.optional(),
  published: z.boolean().optional(),
});

export const deletePostSchema = z.object({
  id: z.string().min(1, "Post id is required"),
});

export const setPublishedSchema = z.object({
  id: z.string().min(1, "Post id is required"),
  published: z.boolean(),
});

export const infinitePostsSchema = z.object({
  cursor: z.string().min(1).nullish(),
  limit: z.number().int().min(1).max(50).default(10),
  authorId: z.string().min(1).optional(),
  /** Filter to posts carrying this tag slug. */
  tagSlug: z.string().min(1).optional(),
  /** Free-text search across title and summary. */
  q: z.string().trim().min(1).max(100).optional(),
  /** Restrict to posts by authors the current user follows. */
  followingFeed: z.boolean().default(false),
  publishedOnly: z.boolean().default(true),
});

export const postTargetSchema = z.object({
  postId: z.string().min(1, "Post id is required"),
});

export const createCommentSchema = z.object({
  postId: z.string().min(1, "Post id is required"),
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment must be at most 2000 characters"),
  parentId: z.string().min(1).nullish(),
});

export const updateCommentSchema = z.object({
  commentId: z.string().min(1, "Comment id is required"),
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment must be at most 2000 characters"),
});

export const deleteCommentSchema = z.object({
  commentId: z.string().min(1, "Comment id is required"),
});

export const followTargetSchema = z.object({
  userId: z.string().min(1, "User id is required"),
});

export const setUserRoleSchema = z.object({
  userId: z.string().min(1, "User id is required"),
  role: z.enum(["USER", "ADMIN"]),
});

export const userTargetSchema = z.object({
  userId: z.string().min(1, "User id is required"),
});

export const notificationIdSchema = z.object({
  id: z.string().min(1, "Notification id is required"),
});

export type CreatePostInput = z.input<typeof createPostSchema>;
export type UpdatePostInput = z.input<typeof updatePostSchema>;
export type InfinitePostsInput = z.input<typeof infinitePostsSchema>;
export type CreateCommentInput = z.input<typeof createCommentSchema>;
