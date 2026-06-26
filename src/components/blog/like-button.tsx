"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toggleLike } from "@/actions/engagement";

interface LikeButtonProps {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
  isAuthenticated: boolean;
}

export function LikeButton({
  postId,
  initialLiked,
  initialCount,
  isAuthenticated,
}: LikeButtonProps) {
  // Authoritative state, reconciled from the server after each action.
  const [base, setBase] = useState({ liked: initialLiked, count: initialCount });
  const [isPending, startTransition] = useTransition();

  // Optimistic view — flips instantly on click, before the DB commits.
  const [optimistic, applyOptimistic] = useOptimistic(base, (state) => ({
    liked: !state.liked,
    count: state.count + (state.liked ? -1 : 1),
  }));

  function handleClick() {
    if (!isAuthenticated) {
      toast.error("Please sign in to like posts.");
      return;
    }

    startTransition(async () => {
      applyOptimistic(null); // instant toggle
      const res = await toggleLike({ postId });
      if (res.success) {
        setBase({ liked: res.data.liked, count: res.data.likeCount });
      } else {
        toast.error(res.error); // optimistic value reverts to `base`
      }
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={optimistic.liked}
      aria-label={optimistic.liked ? "Unlike" : "Like"}
      className={cn(
        "gap-1.5 text-muted-foreground hover:text-red-500",
        optimistic.liked && "text-red-500",
      )}
    >
      <Heart
        className={cn("size-4 transition-transform", optimistic.liked && "fill-current scale-110")}
      />
      <span className="tabular-nums">{optimistic.count}</span>
    </Button>
  );
}
