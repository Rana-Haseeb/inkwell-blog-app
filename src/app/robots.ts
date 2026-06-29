import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site";

/**
 * Allow crawling of public pages; keep authenticated and API surfaces out of
 * the index. Points crawlers at the dynamic sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/admin", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
