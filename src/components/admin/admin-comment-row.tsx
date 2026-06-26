"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteComment } from "@/actions/comments";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

interface AdminCommentRowProps {
  comment: {
    id: string;
    content: string;
    createdAt: string;
    authorName: string | null;
    authorImage: string | null;
    postSlug: string;
    postTitle: string;
  };
}

export function AdminCommentRow({ comment }: AdminCommentRowProps) {
  const [removed, setRemoved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const initials = (comment.authorName ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function remove() {
    if (!window.confirm("Delete this comment? This cannot be undone.")) return;
    startTransition(async () => {
      const res = await deleteComment({ commentId: comment.id });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success("Comment deleted.");
      setRemoved(true);
    });
  }

  if (removed) return null;

  return (
    <div className="flex items-start gap-3 p-4">
      <Avatar className="size-8 shrink-0">
        {comment.authorImage ? (
          <AvatarImage src={comment.authorImage} alt={comment.authorName ?? "User"} />
        ) : null}
        <AvatarFallback className="text-xs">{initials}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-sm">
          <span className="font-medium">{comment.authorName ?? "Anonymous"}</span>
          <span className="text-xs text-muted-foreground">
            {timeAgo(new Date(comment.createdAt))}
          </span>
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm">
          {comment.content}
        </p>
        <Link
          href={`/blog/${comment.postSlug}`}
          className="mt-1 inline-block truncate text-xs text-muted-foreground hover:text-primary"
        >
          on “{comment.postTitle}”
        </Link>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 text-destructive hover:text-destructive"
        onClick={remove}
        disabled={isPending}
        aria-label="Delete comment"
      >
        {isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Trash2 className="size-4" />
        )}
      </Button>
    </div>
  );
}
