"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ExternalLink, Heart, Loader2, MessageSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { setPostPublished, deletePost } from "@/actions/posts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AdminPostRowProps {
  post: {
    id: string;
    title: string;
    slug: string;
    published: boolean;
    authorName: string | null;
    likes: number;
    comments: number;
  };
}

export function AdminPostRow({ post }: AdminPostRowProps) {
  const [published, setPublished] = useState(post.published);
  const [removed, setRemoved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function togglePublished() {
    const next = !published;
    startTransition(async () => {
      const res = await setPostPublished({ id: post.id, published: next });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      setPublished(next);
      toast.success(next ? "Post published." : "Post unpublished.");
    });
  }

  function remove() {
    if (
      !window.confirm(`Delete “${post.title}”? This cannot be undone.`)
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deletePost({ id: post.id });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success("Post deleted.");
      setRemoved(true);
    });
  }

  if (removed) return null;

  return (
    <tr className="hover:bg-muted/30">
      <td className="px-4 py-3">
        <Link
          href={`/blog/${post.slug}`}
          className="inline-flex items-center gap-1 font-medium hover:text-primary"
        >
          <span className="line-clamp-1">{post.title}</span>
          <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
        </Link>
      </td>
      <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
        {post.authorName ?? "Unknown"}
      </td>
      <td className="px-4 py-3">
        <Badge variant={published ? "default" : "secondary"}>
          {published ? "Published" : "Draft"}
        </Badge>
      </td>
      <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Heart className="size-3.5" />
            {post.likes}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="size-3.5" />
            {post.comments}
          </span>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={togglePublished}
            disabled={isPending}
          >
            {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {published ? "Unpublish" : "Publish"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={remove}
            disabled={isPending}
            aria-label="Delete post"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
