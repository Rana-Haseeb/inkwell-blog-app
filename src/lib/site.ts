/** Canonical, public-facing site metadata shared by SEO routes. */

export const SITE_NAME = "Inkwell";
export const SITE_DESCRIPTION = "A modern blogging platform for writers.";

/**
 * The site's absolute base URL, without a trailing slash. Reads `NEXTAUTH_URL`
 * (already required for auth) so production picks up the deployed origin.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
