"use client";

import { useCallback, useEffect, useState } from "react";
import { useInView } from "react-intersection-observer";
import { Loader2 } from "lucide-react";

import type { PostListItemDTO } from "@/lib/dto";
import { getInfinitePosts } from "@/actions/posts";
import { Skeleton } from "@/components/ui/skeleton";
import { PostCard } from "./post-card";

const PAGE_SIZE = 6;

/** Filters carried into every "load more" request so paging stays scoped. */
export interface FeedFilter {
  authorId?: string;
  tagSlug?: string;
  q?: string;
  followingFeed?: boolean;
}

interface InfiniteFeedProps {
  initialItems: PostListItemDTO[];
  initialCursor: string | null;
  filter?: FeedFilter;
  emptyMessage?: string;
}

export function InfiniteFeed({
  initialItems,
  initialCursor,
  filter,
  emptyMessage,
}: InfiniteFeedProps) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [hasMore, setHasMore] = useState(initialCursor !== null);
  const [isLoading, setIsLoading] = useState(false);

  // Sentinel — when it scrolls into view we fetch the next page.
  const { ref, inView } = useInView({ rootMargin: "400px 0px" });

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore || !cursor) return;

    setIsLoading(true);
    const res = await getInfinitePosts({ cursor, limit: PAGE_SIZE, ...filter });
    if (res.success) {
      setItems((prev) => [...prev, ...res.data.items]);
      setCursor(res.data.nextCursor);
      setHasMore(res.data.hasMore);
    } else {
      // Stop trying on error to avoid a tight retry loop.
      setHasMore(false);
    }
    setIsLoading(false);
  }, [isLoading, hasMore, cursor, filter]);

  useEffect(() => {
    if (inView) void loadMore();
  }, [inView, loadMore]);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed py-20 text-center">
        <p className="font-medium">No stories found</p>
        <p className="text-sm text-muted-foreground">
          {emptyMessage ?? "Check back soon — new stories are on the way."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {hasMore ? (
        <div ref={ref} className="flex flex-col gap-6">
          {isLoading ? (
            <>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading more stories…
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-72 rounded-xl" />
                ))}
              </div>
            </>
          ) : null}
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          You&rsquo;ve reached the end ✦
        </p>
      )}
    </div>
  );
}
