/**
 * Pure helpers for turning a post title into a slug and deriving metadata
 * (plain text, reading time) from a TipTap document. No DB or framework
 * imports here so these stay trivially unit-testable.
 */

/** Convert arbitrary text into a URL-safe slug. */
export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      // strip diacritic marks
      .replace(/[̀-ͯ]/g, "")
      // non-alphanumerics become hyphens
      .replace(/[^a-z0-9]+/g, "-")
      // trim leading/trailing hyphens
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "post"
  );
}

type TiptapNode = {
  type?: string;
  text?: string;
  content?: unknown;
};

/** Recursively collect the visible text from a TipTap document node. */
export function extractPlainText(node: unknown): string {
  if (!node || typeof node !== "object") return "";

  const current = node as TiptapNode;
  let text = typeof current.text === "string" ? `${current.text} ` : "";

  if (Array.isArray(current.content)) {
    for (const child of current.content) {
      text += extractPlainText(child);
    }
  }

  return text;
}

/** Estimate reading time in minutes from plain text (~200 wpm, min 1). */
export function estimateReadTime(plainText: string): number {
  const words = plainText.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

/**
 * Extract h1–h3 headings (in document order) from a TipTap document, assigning
 * each a unique slug `id`. Used to build a table of contents; the same ids are
 * applied to the rendered headings client-side so anchor links line up.
 */
export function extractHeadings(doc: unknown): HeadingItem[] {
  if (!doc || typeof doc !== "object") return [];
  const content = (doc as { content?: unknown }).content;
  if (!Array.isArray(content)) return [];

  const headings: HeadingItem[] = [];
  const used = new Set<string>();

  for (const node of content) {
    const n = node as { type?: string; attrs?: { level?: number } };
    if (n.type !== "heading") continue;
    const level = n.attrs?.level ?? 1;
    if (level < 1 || level > 3) continue;

    const text = extractPlainText(node).trim();
    if (!text) continue;

    const base = slugify(text);
    let id = base;
    let i = 2;
    while (used.has(id)) id = `${base}-${i++}`;
    used.add(id);

    headings.push({ id, text, level });
  }

  return headings;
}

/**
 * Normalize a list of raw tag inputs: trim, drop empties, dedupe
 * case-insensitively, and cap length/count. Returns `{ name, slug }` pairs.
 */
export function normalizeTags(
  raw: string[],
  max = 8,
): { name: string; slug: string }[] {
  const seen = new Set<string>();
  const out: { name: string; slug: string }[] = [];

  for (const value of raw) {
    const name = value.trim().slice(0, 30);
    if (!name) continue;
    const slug = slugify(name);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ name, slug });
    if (out.length >= max) break;
  }

  return out;
}
