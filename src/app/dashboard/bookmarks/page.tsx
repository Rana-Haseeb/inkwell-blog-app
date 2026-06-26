import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookmarkX } from "lucide-react";

import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { postCardSelect, toPostListItem } from "@/lib/post-dto";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PostCard } from "@/components/blog/post-card";

export const metadata: Metadata = {
  title: "Bookmarks",
};

export default async function BookmarksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { post: { select: postCardSelect } },
  });

  // Only surface posts that are still published (a draft could have been
  // unpublished after bookmarking).
  const posts = bookmarks
    .map((b) => b.post)
    .filter((p) => p.published)
    .map(toPostListItem);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your bookmarks</h1>
        <p className="text-sm text-muted-foreground">
          Stories you&rsquo;ve saved to read later.
        </p>
      </div>

      {posts.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BookmarkX className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">No bookmarks yet</p>
              <p className="text-sm text-muted-foreground">
                Tap the bookmark icon on any story to save it here.
              </p>
            </div>
            <Button render={<Link href="/blog" />}>Browse stories</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
