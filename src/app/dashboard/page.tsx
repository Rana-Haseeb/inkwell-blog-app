import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, Eye, FileText, Heart, PlusCircle, Send } from "lucide-react";

import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PostsTable } from "@/components/dashboard/posts-table";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const posts = await prisma.post.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      published: true,
      viewCount: true,
      createdAt: true,
      _count: { select: { likes: true, comments: true } },
    },
  });

  const tablePosts = posts.map((post) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    published: post.published,
    viewCount: post.viewCount,
    createdAt: post.createdAt,
    counts: { likes: post._count.likes, comments: post._count.comments },
  }));

  const totalViews = posts.reduce((sum, p) => sum + p.viewCount, 0);
  const totalLikes = posts.reduce((sum, p) => sum + p._count.likes, 0);
  const publishedCount = posts.filter((p) => p.published).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your posts</h1>
          <p className="text-sm text-muted-foreground">
            Manage drafts, track engagement, and publish your work.
          </p>
        </div>
        <div className="flex gap-2">
          <Button render={<Link href="/dashboard/analytics" />} variant="outline">
            <BarChart3 className="size-4" />
            Analytics
          </Button>
          <Button render={<Link href="/dashboard/create" />}>
            <PlusCircle className="size-4" />
            New Post
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total posts" value={posts.length} icon={FileText} />
        <StatCard label="Published" value={publishedCount} icon={Send} />
        <StatCard label="Total views" value={totalViews} icon={Eye} />
        <StatCard label="Total likes" value={totalLikes} icon={Heart} />
      </div>

      {tablePosts.length > 0 ? (
        <PostsTable posts={tablePosts} />
      ) : (
        <EmptyState />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card>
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
  );
}

function EmptyState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <FileText className="size-6" />
        </div>
        <div className="space-y-1">
          <p className="font-medium">No posts yet</p>
          <p className="text-sm text-muted-foreground">
            Write your first story and share it with the world.
          </p>
        </div>
        <Button render={<Link href="/dashboard/create" />}>
          <PlusCircle className="size-4" />
          Create your first post
        </Button>
      </CardContent>
    </Card>
  );
}
