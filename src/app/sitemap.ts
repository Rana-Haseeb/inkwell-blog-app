import type { MetadataRoute } from "next";

import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";

// Refresh the generated sitemap at most hourly.
export const revalidate = 3600;

/**
 * Dynamic sitemap covering static pages plus every published post, the tags
 * that carry published posts, and authors who have published. Private areas
 * (dashboard, admin, API) are intentionally excluded and also blocked in
 * robots.ts.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();

  const [posts, tags, authors] = await Promise.all([
    prisma.post.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.tag.findMany({
      where: { posts: { some: { published: true } } },
      select: { slug: true },
    }),
    prisma.user.findMany({
      where: { posts: { some: { published: true } } },
      select: { id: true, updatedAt: true },
    }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/blog`, changeFrequency: "daily", priority: 0.9 },
  ];

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const tagRoutes: MetadataRoute.Sitemap = tags.map((tag) => ({
    url: `${base}/blog/tag/${tag.slug}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const authorRoutes: MetadataRoute.Sitemap = authors.map((author) => ({
    url: `${base}/author/${author.id}`,
    lastModified: author.updatedAt,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  return [...staticRoutes, ...postRoutes, ...tagRoutes, ...authorRoutes];
}
