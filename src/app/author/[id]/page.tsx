import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Eye, FileText, Heart, Users } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { postCardSelect, toPostListItem } from "@/lib/post-dto";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PostCard } from "@/components/blog/post-card";
import { FollowButton } from "@/components/author/follow-button";

async function getAuthor(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      bio: true,
      image: true,
      role: true,
      createdAt: true,
      _count: { select: { followers: true, following: true } },
      posts: {
        where: { published: true },
        orderBy: { createdAt: "desc" },
        select: postCardSelect,
      },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const author = await prisma.user.findUnique({
    where: { id },
    select: { name: true, bio: true },
  });

  if (!author) return { title: "Author not found" };

  const name = author.name ?? "Anonymous";
  return {
    title: name,
    description: author.bio ?? `Read stories by ${name} on Inkwell.`,
  };
}

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [author, viewer] = await Promise.all([getAuthor(id), getCurrentUser()]);

  if (!author) notFound();

  const isSelf = viewer?.id === author.id;
  const isFollowing =
    viewer && !isSelf
      ? Boolean(
          await prisma.follow.findUnique({
            where: {
              followerId_followingId: {
                followerId: viewer.id,
                followingId: author.id,
              },
            },
            select: { id: true },
          }),
        )
      : false;

  const posts = author.posts.map(toPostListItem);
  const totalViews = author.posts.reduce((sum, p) => sum + p.viewCount, 0);
  const totalLikes = author.posts.reduce((sum, p) => sum + p._count.likes, 0);

  const initials = (author.name ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Profile header */}
      <header className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:gap-6 sm:text-left">
        <Avatar className="size-24 border">
          {author.image ? (
            <AvatarImage src={author.image} alt={author.name ?? "Author"} />
          ) : null}
          <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
        </Avatar>

        <div className="space-y-3">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {author.name ?? "Anonymous"}
            </h1>
            {author.role === "ADMIN" ? <Badge>Admin</Badge> : null}
            {!isSelf ? (
              <FollowButton
                targetUserId={author.id}
                initialFollowing={isFollowing}
                isAuthenticated={Boolean(viewer)}
              />
            ) : null}
          </div>

          {author.bio ? (
            <p className="max-w-2xl text-muted-foreground">{author.bio}</p>
          ) : (
            <p className="max-w-2xl text-sm text-muted-foreground italic">
              This author hasn&rsquo;t added a bio yet.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-muted-foreground sm:justify-start">
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-4" />
              <span className="font-medium text-foreground">
                {author._count.followers}
              </span>{" "}
              {author._count.followers === 1 ? "follower" : "followers"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="font-medium text-foreground">
                {author._count.following}
              </span>{" "}
              following
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="size-4" />
              {posts.length} {posts.length === 1 ? "post" : "posts"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="size-4" />
              {totalViews} views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="size-4" />
              {totalLikes} likes
            </span>
            <span>
              Joined{" "}
              {author.createdAt.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>
        </div>
      </header>

      {/* Posts */}
      <section className="mt-10">
        <h2 className="mb-5 text-lg font-semibold">
          {author.name ? `Stories by ${author.name}` : "Stories"}
        </h2>

        {posts.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
            No published stories yet.
          </p>
        )}
      </section>
    </div>
  );
}
