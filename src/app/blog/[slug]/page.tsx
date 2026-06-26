import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { JSONContent } from "@tiptap/core";
import { ArrowLeft, Clock, Eye } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { formatDate } from "@/lib/format";
import { extractHeadings } from "@/lib/utils/content";
import { postCardSelect, toPostListItem } from "@/lib/post-dto";
import type { CommentDTO } from "@/lib/dto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { PostContent } from "@/components/blog/post-content";
import { ViewCounter } from "@/components/blog/view-counter";
import { LikeButton } from "@/components/blog/like-button";
import { BookmarkButton } from "@/components/blog/bookmark-button";
import { ShareButtons } from "@/components/blog/share-buttons";
import { TagChips } from "@/components/blog/tag-chips";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { PostCard } from "@/components/blog/post-card";
import { CommentsSection } from "@/components/comments/comments-section";

const EMPTY_DOC: JSONContent = { type: "doc", content: [] };

function parseContent(raw: string): JSONContent {
  try {
    const parsed = JSON.parse(raw) as JSONContent;
    return parsed?.type === "doc" ? parsed : EMPTY_DOC;
  } catch {
    return EMPTY_DOC;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.post.findUnique({
    where: { slug },
    select: {
      title: true,
      summary: true,
      coverImage: true,
      published: true,
      createdAt: true,
      updatedAt: true,
      author: { select: { name: true } },
    },
  });

  if (!post) {
    return { title: "Post not found" };
  }

  const description = post.summary ?? `Read "${post.title}" on Inkwell.`;
  const images = post.coverImage
    ? [{ url: post.coverImage, alt: post.title }]
    : undefined;

  return {
    title: post.title,
    description,
    authors: post.author.name ? [{ name: post.author.name }] : undefined,
    // Don't let unpublished drafts get indexed if their URL leaks.
    robots: post.published ? undefined : { index: false, follow: false },
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: `/blog/${slug}`,
      siteName: "Inkwell",
      publishedTime: post.createdAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: post.author.name ? [post.author.name] : undefined,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: post.title,
      description,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const viewer = await getCurrentUser();

  const post = await prisma.post.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      slug: true,
      content: true,
      summary: true,
      coverImage: true,
      published: true,
      viewCount: true,
      readTime: true,
      createdAt: true,
      authorId: true,
      author: { select: { id: true, name: true, image: true } },
      tags: { select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } },
      _count: { select: { likes: true, bookmarks: true, comments: true } },
    },
  });

  if (!post) {
    notFound();
  }

  const isOwnerOrAdmin =
    viewer && (viewer.id === post.authorId || viewer.role === "ADMIN");

  // Drafts are only visible to their author or an admin.
  if (!post.published && !isOwnerOrAdmin) {
    notFound();
  }

  // Viewer-specific like / bookmark state.
  let liked = false;
  let bookmarked = false;
  if (viewer) {
    const [likeRow, bookmarkRow] = await Promise.all([
      prisma.like.findUnique({
        where: { userId_postId: { userId: viewer.id, postId: post.id } },
        select: { id: true },
      }),
      prisma.bookmark.findUnique({
        where: { userId_postId: { userId: viewer.id, postId: post.id } },
        select: { id: true },
      }),
    ]);
    liked = Boolean(likeRow);
    bookmarked = Boolean(bookmarkRow);
  }

  const rawComments = await prisma.comment.findMany({
    where: { postId: post.id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      content: true,
      parentId: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { id: true, name: true, image: true } },
    },
  });

  const comments: CommentDTO[] = rawComments.map((c) => ({
    id: c.id,
    content: c.content,
    postId: post.id,
    parentId: c.parentId,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    author: c.user,
  }));

  const content = parseContent(post.content);
  const headings = extractHeadings(content);

  // Related stories: published posts sharing a tag or the same author.
  const tagSlugs = post.tags.map((t) => t.slug);
  const relatedRows = await prisma.post.findMany({
    where: {
      published: true,
      id: { not: post.id },
      OR: [
        ...(tagSlugs.length > 0
          ? [{ tags: { some: { slug: { in: tagSlugs } } } }]
          : []),
        { authorId: post.authorId },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: postCardSelect,
  });
  const relatedPosts = relatedRows.map(toPostListItem);

  const isAuthenticated = Boolean(viewer);
  const authorInitials = (post.author.name ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <ReadingProgress />
      <ViewCounter postId={post.id} />

      <Button
        render={<Link href="/blog" />}
        variant="ghost"
        size="sm"
        className="-ml-2 mb-6"
      >
        <ArrowLeft className="size-4" />
        All stories
      </Button>

      <header className="space-y-4">
        {!post.published ? <Badge variant="secondary">Draft preview</Badge> : null}

        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {post.title}
        </h1>

        {post.summary ? (
          <p className="text-lg text-muted-foreground">{post.summary}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={`/author/${post.author.id}`}
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
          >
            <Avatar className="size-9">
              {post.author.image ? (
                <AvatarImage
                  src={post.author.image}
                  alt={post.author.name ?? "Author"}
                />
              ) : null}
              <AvatarFallback>{authorInitials}</AvatarFallback>
            </Avatar>
            <div className="text-sm">
              <p className="font-medium hover:text-primary">
                {post.author.name ?? "Anonymous"}
              </p>
              <p className="text-muted-foreground">
                {formatDate(post.createdAt)}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-4" />
              {post.readTime} min read
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="size-4" />
              {post.viewCount} views
            </span>
          </div>
        </div>

        <TagChips tags={post.tags} />
      </header>

      {post.coverImage ? (
        <div className="relative my-8 aspect-[16/9] w-full overflow-hidden rounded-xl border bg-muted">
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      ) : (
        <Separator className="my-8" />
      )}

      {headings.length >= 2 ? (
        <div className="mb-8">
          <TableOfContents headings={headings} />
        </div>
      ) : null}

      <PostContent content={content} />

      <Separator className="my-8" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <LikeButton
            postId={post.id}
            initialLiked={liked}
            initialCount={post._count.likes}
            isAuthenticated={isAuthenticated}
          />
          <BookmarkButton
            postId={post.id}
            initialBookmarked={bookmarked}
            initialCount={post._count.bookmarks}
            isAuthenticated={isAuthenticated}
          />
        </div>
        <ShareButtons slug={post.slug} title={post.title} />
      </div>

      {relatedPosts.length > 0 ? (
        <>
          <Separator className="my-8" />
          <section className="space-y-5">
            <h2 className="text-xl font-semibold tracking-tight">
              More stories
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((related) => (
                <PostCard key={related.id} post={related} />
              ))}
            </div>
          </section>
        </>
      ) : null}

      <Separator className="my-8" />

      <CommentsSection
        postId={post.id}
        initialComments={comments}
        isAuthenticated={isAuthenticated}
        currentUserId={viewer?.id ?? null}
      />
    </article>
  );
}
