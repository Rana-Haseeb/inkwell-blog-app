import type { Metadata } from "next";

import { prisma } from "@/lib/prisma";
import { AdminPostRow } from "@/components/admin/admin-post-row";

export const metadata: Metadata = { title: "Admin · Posts" };

export default async function AdminPostsPage() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      slug: true,
      published: true,
      createdAt: true,
      author: { select: { name: true } },
      _count: { select: { likes: true, comments: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Posts ({posts.length})</h2>
        <p className="text-sm text-muted-foreground">
          Unpublish or delete any post across the platform.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Author</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">
                Engagement
              </th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {posts.map((post) => (
              <AdminPostRow
                key={post.id}
                post={{
                  id: post.id,
                  title: post.title,
                  slug: post.slug,
                  published: post.published,
                  authorName: post.author.name,
                  likes: post._count.likes,
                  comments: post._count.comments,
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
