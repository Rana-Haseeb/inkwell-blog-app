import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  FileText,
  Heart,
  MessageSquare,
  TrendingUp,
} from "lucide-react";

import { getCurrentUser } from "@/lib/auth-helpers";
import { getAuthorAnalytics } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AnalyticsChart } from "@/components/dashboard/analytics-chart";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/dashboard/analytics");

  const analytics = await getAuthorAnalytics(user.id, 30);
  const hasActivity = analytics.daily.some(
    (d) => d.views + d.likes + d.comments > 0,
  );

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Button
          render={<Link href="/dashboard" />}
          variant="ghost"
          size="sm"
          className="-ml-2"
        >
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Button>
        <div className="flex items-center gap-2">
          <TrendingUp className="size-5 text-primary" />
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Engagement across your posts over the last {analytics.rangeDays} days.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Views (30d)" value={analytics.windowTotals.views} icon={Eye} />
        <StatCard label="Likes (30d)" value={analytics.windowTotals.likes} icon={Heart} />
        <StatCard
          label="Comments (30d)"
          value={analytics.windowTotals.comments}
          icon={MessageSquare}
        />
        <StatCard
          label="Published posts"
          value={analytics.totals.published}
          icon={FileText}
        />
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div>
            <h2 className="font-semibold">Activity over time</h2>
            <p className="text-sm text-muted-foreground">
              Daily views, likes, and comments.
            </p>
          </div>
          {hasActivity ? (
            <AnalyticsChart data={analytics.daily} />
          ) : (
            <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              <TrendingUp className="size-8 opacity-40" />
              <p>No activity yet in this window.</p>
              <p>Views, likes, and comments will appear here as readers engage.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="font-semibold">Top posts</h2>
        {analytics.topPosts.length > 0 ? (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 text-right font-medium">Views</th>
                  <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">
                    Likes
                  </th>
                  <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">
                    Comments
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {analytics.topPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/blog/${post.slug}`}
                          className="line-clamp-1 font-medium hover:text-primary"
                        >
                          {post.title}
                        </Link>
                        {!post.published ? (
                          <Badge variant="secondary" className="shrink-0">
                            Draft
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{post.views}</td>
                    <td className="hidden px-4 py-3 text-right tabular-nums sm:table-cell">
                      {post.likes}
                    </td>
                    <td className="hidden px-4 py-3 text-right tabular-nums sm:table-cell">
                      {post.comments}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Publish a post to start tracking its performance.
            </CardContent>
          </Card>
        )}
      </div>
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
