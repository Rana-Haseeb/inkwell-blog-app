"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { toggleFollow } from "@/actions/follow";
import { Button } from "@/components/ui/button";

interface FollowButtonProps {
  targetUserId: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
}

export function FollowButton({
  targetUserId,
  initialFollowing,
  isAuthenticated,
}: FollowButtonProps) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [hovered, setHovered] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=/author/${targetUserId}`);
      return;
    }

    const next = !following;
    setFollowing(next); // optimistic

    startTransition(async () => {
      const res = await toggleFollow({ userId: targetUserId });
      if (!res.success) {
        setFollowing(!next); // revert
        toast.error(res.error);
        return;
      }
      setFollowing(res.data.following);
      router.refresh(); // refresh follower count on the page
    });
  }

  if (following) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={hovered ? "border-destructive text-destructive" : undefined}
      >
        <UserCheck className="size-4" />
        {hovered ? "Unfollow" : "Following"}
      </Button>
    );
  }

  return (
    <Button type="button" size="sm" disabled={isPending} onClick={handleClick}>
      <UserPlus className="size-4" />
      Follow
    </Button>
  );
}
