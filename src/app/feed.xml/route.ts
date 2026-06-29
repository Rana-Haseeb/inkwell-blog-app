import { prisma } from "@/lib/prisma";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Regenerate the feed at most hourly.
export const revalidate = 3600;

/** Escape the five XML predefined entities for safe inclusion in elements. */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * RSS 2.0 feed of the most recent published posts. Served at `/feed.xml` and
 * advertised via the `<link rel="alternate">` tag in the root layout metadata.
 */
export async function GET() {
  const base = getSiteUrl();

  const posts = await prisma.post.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      title: true,
      slug: true,
      summary: true,
      createdAt: true,
      author: { select: { name: true } },
    },
  });

  const lastBuildDate = (posts[0]?.createdAt ?? new Date()).toUTCString();

  const items = posts
    .map((post) => {
      const url = `${base}/blog/${post.slug}`;
      const description = post.summary ?? `Read "${post.title}" on ${SITE_NAME}.`;
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${post.createdAt.toUTCString()}</pubDate>
      ${post.author.name ? `<author>${escapeXml(post.author.name)}</author>` : ""}
      <description>${escapeXml(description)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(base)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${base}/feed.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
