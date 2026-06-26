import type { Prisma } from "@/generated/prisma/client";
import type { PostListItemDTO } from "@/lib/dto";

/**
 * Shared Prisma `select` for rendering a post card. Use with `toPostListItem`
 * to produce the serializable DTO that `<PostCard />` expects.
 */
export const postCardSelect = {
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
} satisfies Prisma.PostSelect;

type PostCardPayload = Prisma.PostGetPayload<{ select: typeof postCardSelect }>;

/** Map a Prisma post (selected via `postCardSelect`) to a `PostListItemDTO`. */
export function toPostListItem(post: PostCardPayload): PostListItemDTO {
  return {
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
    // The card doesn't render viewer-specific state; default to false.
    likedByMe: false,
    bookmarkedByMe: false,
  };
}
