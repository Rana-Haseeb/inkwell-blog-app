import type { Metadata } from "next";
import Link from "next/link";

import { getInfinitePosts } from "@/actions/posts";
import { getCurrentUser } from "@/lib/auth-helpers";
import { cn } from "@/lib/utils";
import { InfiniteFeed } from "@/components/blog/infinite-feed";

export const metadata: Metadata = {
  title: "Latest stories",
  description: "Fresh writing from the Inkwell community.",
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ feed?: string }>;
}) {
  const { feed } = await searchParams;
  const user = await getCurrentUser();
  const following = feed === "following" && Boolean(user);

  const res = await getInfinitePosts({
    limit: 6,
    publishedOnly: true,
    followingFeed: following,
  });
  const initialItems = res.success ? res.data.items : [];
  const initialCursor = res.success ? res.data.nextCursor : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8 space-y-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {following ? "Following" : "Latest stories"}
          </h1>
          <p className="text-muted-foreground">
            {following
              ? "Fresh posts from the authors you follow."
              : "Fresh writing from the community — scroll to explore."}
          </p>
        </div>

        {user ? (
          <div className="flex gap-1 border-b">
            <FeedTab href="/blog" label="Latest" active={!following} />
            <FeedTab
              href="/blog?feed=following"
              label="Following"
              active={following}
            />
          </div>
        ) : null}
      </header>

      <InfiniteFeed
        // Remount when switching tabs so the feed resets to the new server
        // page instead of keeping the previous tab's posts in state.
        key={following ? "following" : "latest"}
        initialItems={initialItems}
        initialCursor={initialCursor}
        filter={{ followingFeed: following }}
        emptyMessage={
          following
            ? "You're not following anyone yet, or they haven't posted. Find authors to follow!"
            : "Check back soon — new stories are on the way."
        }
      />
    </div>
  );
}

function FeedTab({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors",
        active
          ? "border-primary text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );
}
