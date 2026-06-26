import type { Metadata } from "next";
import {
  FileText,
  Heart,
  MessageSquare,
  Send,
  UserCog,
  Users,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin · Overview" };

export default async function AdminOverviewPage() {
  const [users, admins, posts, published, comments, likes] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.post.count(),
    prisma.post.count({ where: { published: true } }),
    prisma.comment.count(),
    prisma.like.count(),
  ]);

  const stats = [
    { label: "Users", value: users, icon: Users },
    { label: "Admins", value: admins, icon: UserCog },
    { label: "Posts", value: posts, icon: FileText },
    { label: "Published", value: published, icon: Send },
    { label: "Comments", value: comments, icon: MessageSquare },
    { label: "Likes", value: likes, icon: Heart },
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        A bird&rsquo;s-eye view of the platform. Use the tabs above to manage
        users, moderate posts, and remove comments.
      </p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-2xl font-semibold tabular-nums">{value}</p>
              </div>
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Icon className="size-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
