"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toggleBookmark } from "@/actions/engagement";

interface BookmarkButtonProps {
  postId: string;
  initialBookmarked: boolean;
  initialCount: number;
  isAuthenticated: boolean;
}

export function BookmarkButton({
  postId,
  initialBookmarked,
  initialCount,
  isAuthenticated,
}: BookmarkButtonProps) {
  const [base, setBase] = useState({
    bookmarked: initialBookmarked,
    count: initialCount,
  });
  const [isPending, startTransition] = useTransition();

  const [optimistic, applyOptimistic] = useOptimistic(base, (state) => ({
    bookmarked: !state.bookmarked,
    count: state.count + (state.bookmarked ? -1 : 1),
  }));

  function handleClick() {
    if (!isAuthenticated) {
      toast.error("Please sign in to bookmark posts.");
      return;
    }

    startTransition(async () => {
      applyOptimistic(null);
      const res = await toggleBookmark({ postId });
      if (res.success) {
        setBase({ bookmarked: res.data.bookmarked, count: res.data.bookmarkCount });
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={optimistic.bookmarked}
      aria-label={optimistic.bookmarked ? "Remove bookmark" : "Bookmark"}
      className={cn(
        "gap-1.5 text-muted-foreground hover:text-primary",
        optimistic.bookmarked && "text-primary",
      )}
    >
      <Bookmark
        className={cn(
          "size-4 transition-transform",
          optimistic.bookmarked && "fill-current scale-110",
        )}
      />
      <span className="tabular-nums">{optimistic.count}</span>
    </Button>
  );
}
