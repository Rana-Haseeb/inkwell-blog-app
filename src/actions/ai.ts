"use server";

import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { generateText, AIError, isAIConfigured } from "@/lib/openrouter";
import { checkRateLimit, RATE_LIMITS, retryAfterText } from "@/lib/rate-limit";
import {
  generateSummarySchema,
  generateTagsSchema,
  generateTitleSchema,
  improveTextSchema,
} from "@/lib/validations/ai";

/**
 * Server Actions that power the in-editor AI writing assistant (Google Gemini).
 * All run behind an auth check and a per-user rate limit; the API key never
 * leaves the server. Each returns a structured ActionResult so the editor can
 * surface errors as toasts without throwing across the boundary.
 */

/** Gate every AI call: must be signed in, configured, and under the rate limit. */
async function guardAI(): Promise<ActionResult<{ userId: string }>> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in to use the AI assistant.");
  if (!isAIConfigured()) {
    return fail("The AI assistant isn't configured on this server.");
  }

  const rl = checkRateLimit(`ai:${user.id}`, RATE_LIMITS.ai);
  if (!rl.success) {
    return fail(
      `You're using the AI assistant too quickly. Try again in ${retryAfterText(
        rl.retryAfterMs,
      )}.`,
    );
  }

  return ok({ userId: user.id });
}

/** Strip stray markdown fences / surrounding quotes the model sometimes adds. */
function cleanLine(line: string): string {
  return line
    .replace(/^["'`*\-\d.)\s]+/, "")
    .replace(/["'`*\s]+$/, "")
    .trim();
}

// ---------------------------------------------------------------------------
// improveText — rewrite the selected prose
// ---------------------------------------------------------------------------

const MODE_INSTRUCTION: Record<string, string> = {
  improve:
    "Rewrite the text to be clearer, more engaging, and well-structured, preserving the original meaning and approximate length.",
  shorten: "Rewrite the text to be more concise, keeping the key points.",
  expand: "Expand the text with more detail and supporting context, keeping the same tone.",
  fix: "Fix grammar, spelling, and punctuation. Make only minimal edits; do not change the meaning or style.",
};

export async function improveText(
  input: unknown,
): Promise<ActionResult<{ text: string }>> {
  const guard = await guardAI();
  if (!guard.success) return guard;

  const parsed = improveTextSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { text, mode } = parsed.data;

  try {
    const result = await generateText({
      system:
        "You are an expert editor for a blogging platform. " +
        MODE_INSTRUCTION[mode] +
        " Return ONLY the rewritten text with no preamble, no quotation marks, and no markdown code fences.",
      prompt: text,
      temperature: 0.6,
      maxOutputTokens: 2048,
    });
    return ok({ text: result.trim() });
  } catch (error) {
    return fail(error instanceof AIError ? error.message : "AI request failed.");
  }
}

// ---------------------------------------------------------------------------
// generateTitle — propose a few headline options
// ---------------------------------------------------------------------------

export async function generateTitle(
  input: unknown,
): Promise<ActionResult<{ titles: string[] }>> {
  const guard = await guardAI();
  if (!guard.success) return guard;

  const parsed = generateTitleSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  try {
    const result = await generateText({
      system:
        "You are a headline writer for a blog. Given the article body, suggest 5 concise, " +
        "compelling titles (each under 70 characters). Return ONLY the titles, one per line, " +
        "with no numbering, quotes, or extra commentary.",
      prompt: parsed.data.content.slice(0, 12_000),
      temperature: 0.9,
      maxOutputTokens: 256,
    });

    const titles = result
      .split("\n")
      .map(cleanLine)
      .filter(Boolean)
      .slice(0, 5);

    if (titles.length === 0) return fail("The AI couldn't suggest a title. Try again.");
    return ok({ titles });
  } catch (error) {
    return fail(error instanceof AIError ? error.message : "AI request failed.");
  }
}

// ---------------------------------------------------------------------------
// generateSummary — one-paragraph teaser
// ---------------------------------------------------------------------------

export async function generateSummary(
  input: unknown,
): Promise<ActionResult<{ summary: string }>> {
  const guard = await guardAI();
  if (!guard.success) return guard;

  const parsed = generateSummarySchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { content, title } = parsed.data;

  try {
    const result = await generateText({
      system:
        "You write short blog summaries used as feed teasers. Write a single engaging " +
        "paragraph of at most 280 characters that captures the article. Return ONLY the " +
        "summary text — no labels, quotes, or markdown.",
      prompt: `${title ? `Title: ${title}\n\n` : ""}${content.slice(0, 12_000)}`,
      temperature: 0.7,
      maxOutputTokens: 256,
    });

    // Enforce the column limit even if the model overshoots.
    const summary = result.replace(/\s+/g, " ").trim().slice(0, 500);
    return ok({ summary });
  } catch (error) {
    return fail(error instanceof AIError ? error.message : "AI request failed.");
  }
}

// ---------------------------------------------------------------------------
// generateTags — topic suggestions
// ---------------------------------------------------------------------------

export async function generateTags(
  input: unknown,
): Promise<ActionResult<{ tags: string[] }>> {
  const guard = await guardAI();
  if (!guard.success) return guard;

  const parsed = generateTagsSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { content, title } = parsed.data;

  try {
    const result = await generateText({
      system:
        "You categorize blog posts. Suggest 3-6 short, lowercase topic tags (1-2 words each). " +
        "Return ONLY a comma-separated list — no numbering, hashtags, or extra text.",
      prompt: `${title ? `Title: ${title}\n\n` : ""}${content.slice(0, 12_000)}`,
      temperature: 0.5,
      maxOutputTokens: 128,
    });

    const tags = Array.from(
      new Set(
        result
          .split(/[,\n]/)
          .map((t) => cleanLine(t).toLowerCase())
          .filter((t) => t.length > 0 && t.length <= 30),
      ),
    ).slice(0, 6);

    if (tags.length === 0) return fail("The AI couldn't suggest tags. Try again.");
    return ok({ tags });
  } catch (error) {
    return fail(error instanceof AIError ? error.message : "AI request failed.");
  }
}
