import Link from "next/link";
import Image from "next/image";
import { Clock, Heart, ImageIcon, MessageSquare } from "lucide-react";

import type { PostListItemDTO } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { TagChips } from "@/components/blog/tag-chips";

export function PostCard({ post }: { post: PostListItemDTO }) {
  const authorInitials = (post.author.name ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-muted">
        {post.coverImage ? (
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-8" />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <Link href={`/blog/${post.slug}`} className="space-y-2">
          <h2 className="line-clamp-2 text-lg font-semibold leading-snug group-hover:text-primary">
            {post.title}
          </h2>
          {post.summary ? (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {post.summary}
            </p>
          ) : null}
        </Link>

        {post.tags.length > 0 ? <TagChips tags={post.tags.slice(0, 3)} /> : null}

        <div className="mt-auto flex items-center justify-between pt-2">
          <Link
            href={`/author/${post.author.id}`}
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
          >
            <Avatar className="size-7">
              {post.author.image ? (
                <AvatarImage src={post.author.image} alt={post.author.name ?? "Author"} />
              ) : null}
              <AvatarFallback className="text-xs">{authorInitials}</AvatarFallback>
            </Avatar>
            <div className="text-xs">
              <p className="font-medium leading-none hover:text-primary">
                {post.author.name ?? "Anonymous"}
              </p>
              <p className="text-muted-foreground">{formatDate(post.createdAt)}</p>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {post.readTime}m
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="size-3.5" />
              {post.counts.likes}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3.5" />
              {post.counts.comments}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
