import type { Metadata } from "next";

import { getInfinitePosts } from "@/actions/posts";
import { InfiniteFeed } from "@/components/blog/infinite-feed";

export const metadata: Metadata = {
  title: "Latest stories",
  description: "Fresh writing from the Inkwell community.",
};

export default async function BlogPage() {
  const res = await getInfinitePosts({ limit: 6, publishedOnly: true });
  const initialItems = res.success ? res.data.items : [];
  const initialCursor = res.success ? res.data.nextCursor : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-10 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Latest stories</h1>
        <p className="text-muted-foreground">
          Fresh writing from the community — scroll to explore.
        </p>
      </header>

      <InfiniteFeed initialItems={initialItems} initialCursor={initialCursor} />
    </div>
  );
}
