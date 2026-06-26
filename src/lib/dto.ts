/** Serializable shapes returned by the post Server Actions. */

export interface PostAuthorDTO {
  id: string;
  name: string | null;
  image: string | null;
}

export interface TagDTO {
  id: string;
  name: string;
  slug: string;
}

export interface PostListItemDTO {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  coverImage: string | null;
  published: boolean;
  viewCount: number;
  readTime: number;
  createdAt: Date;
  updatedAt: Date;
  author: PostAuthorDTO;
  tags: TagDTO[];
  counts: {
    likes: number;
    bookmarks: number;
    comments: number;
  };
  /** Whether the requesting user has liked / bookmarked this post. */
  likedByMe: boolean;
  bookmarkedByMe: boolean;
}

export interface PaginatedPostsDTO {
  items: PostListItemDTO[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CommentDTO {
  id: string;
  content: string;
  postId: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
  author: PostAuthorDTO;
}

export type NotificationType = "LIKE" | "COMMENT" | "REPLY" | "FOLLOW";

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  read: boolean;
  createdAt: Date;
  actor: PostAuthorDTO;
  /** Post context (for LIKE / COMMENT / REPLY); null for FOLLOW. */
  post: { slug: string; title: string } | null;
}
