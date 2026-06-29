import { prisma } from "@/lib/prisma";

/**
 * Aggregated, author-scoped analytics for the dashboard. Event rows (views,
 * likes, comments) over the window are small per author, so we fetch their
 * timestamps and bucket them by day in JS rather than relying on DB date
 * truncation — keeping it portable and simple.
 */

export interface DailyPoint {
  /** ISO date key (YYYY-MM-DD). */
  date: string;
  /** Short display label, e.g. "Jun 26". */
  label: string;
  views: number;
  likes: number;
  comments: number;
}

export interface TopPost {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  views: number;
  likes: number;
  comments: number;
}

export interface AuthorAnalytics {
  rangeDays: number;
  daily: DailyPoint[];
  /** All-time post counts. */
  totals: { posts: number; published: number };
  /** Sums within the selected window (not all-time). */
  windowTotals: { views: number; likes: number; comments: number };
  topPosts: TopPost[];
}

const labelFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

/** UTC YYYY-MM-DD key for a date. */
function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getAuthorAnalytics(
  authorId: string,
  rangeDays = 30,
): Promise<AuthorAnalytics> {
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - (rangeDays - 1));
  since.setUTCHours(0, 0, 0, 0);

  const authorPosts = { post: { authorId } };

  const [views, likes, comments, postCount, publishedCount, topRows] =
    await Promise.all([
      prisma.postView.findMany({
        where: { ...authorPosts, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      prisma.like.findMany({
        where: { ...authorPosts, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      prisma.comment.findMany({
        where: { ...authorPosts, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      prisma.post.count({ where: { authorId } }),
      prisma.post.count({ where: { authorId, published: true } }),
      prisma.post.findMany({
        where: { authorId },
        orderBy: { viewCount: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          published: true,
          viewCount: true,
          _count: { select: { likes: true, comments: true } },
        },
      }),
    ]);

  // Seed an ordered map of every day in the window so gaps render as zero.
  const buckets = new Map<string, DailyPoint>();
  for (let i = 0; i < rangeDays; i += 1) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = dayKey(d);
    buckets.set(key, { date: key, label: labelFmt.format(d), views: 0, likes: 0, comments: 0 });
  }

  const bump = (rows: { createdAt: Date }[], field: "views" | "likes" | "comments") => {
    for (const row of rows) {
      const point = buckets.get(dayKey(row.createdAt));
      if (point) point[field] += 1;
    }
  };
  bump(views, "views");
  bump(likes, "likes");
  bump(comments, "comments");

  const daily = Array.from(buckets.values());

  return {
    rangeDays,
    daily,
    totals: { posts: postCount, published: publishedCount },
    windowTotals: {
      views: views.length,
      likes: likes.length,
      comments: comments.length,
    },
    topPosts: topRows.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      published: p.published,
      views: p.viewCount,
      likes: p._count.likes,
      comments: p._count.comments,
    })),
  };
}
