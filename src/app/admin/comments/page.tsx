import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { AdminCommentRow } from "@/components/admin/admin-comment-row";

export const metadata: Metadata = { title: "Admin · Comments" };

export default async function AdminCommentsPage() {
  const comments = await prisma.comment.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      content: true,
      createdAt: true,
      user: { select: { name: true, image: true } },
      post: { select: { slug: true, title: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Recent comments</h2>
        <p className="text-sm text-muted-foreground">
          The 50 most recent comments. Remove anything that breaks the rules.
        </p>
      </div>

      {comments.length === 0 ? (
        <div className="rounded-lg border border-dashed py-16 text-center">
          <MessageSquare className="mx-auto mb-2 size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        </div>
      ) : (
        <div className="divide-y rounded-lg border">
          {comments.map((c) => (
            <AdminCommentRow
              key={c.id}
              comment={{
                id: c.id,
                content: c.content,
                createdAt: c.createdAt.toISOString(),
                authorName: c.user.name,
                authorImage: c.user.image,
                postSlug: c.post.slug,
                postTitle: c.post.title,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
