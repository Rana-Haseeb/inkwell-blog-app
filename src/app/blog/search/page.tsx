import type { Metadata } from "next";
import { Search as SearchIcon } from "lucide-react";

import { getInfinitePosts } from "@/actions/posts";
import { InfiniteFeed } from "@/components/blog/infinite-feed";
import { SearchBar } from "@/components/blog/search-bar";

export const metadata: Metadata = {
  title: "Search",
  description: "Search stories on Inkwell.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const res = query
    ? await getInfinitePosts({ limit: 6, q: query, publishedOnly: true })
    : null;

  const initialItems = res?.success ? res.data.items : [];
  const initialCursor = res?.success ? res.data.nextCursor : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8 space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Search stories</h1>
        <SearchBar initialQuery={query} autoFocus className="max-w-xl" />
        {query ? (
          <p className="text-sm text-muted-foreground">
            Results for{" "}
            <span className="font-medium text-foreground">
              &ldquo;{query}&rdquo;
            </span>
          </p>
        ) : null}
      </header>

      {query ? (
        <InfiniteFeed
          // Reset the feed when the query changes.
          key={query}
          initialItems={initialItems}
          initialCursor={initialCursor}
          filter={{ q: query }}
          emptyMessage={`No stories match “${query}”. Try a different search.`}
        />
      ) : (
        <div className="rounded-xl border border-dashed py-20 text-center">
          <SearchIcon className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="font-medium">Search Inkwell</p>
          <p className="text-sm text-muted-foreground">
            Find stories by title or summary.
          </p>
        </div>
      )}
    </div>
  );
}
