/**
 * Minimal server-side client for the OpenRouter chat-completions API.
 *
 * OpenRouter exposes an OpenAI-compatible endpoint, so we talk to it directly
 * with `fetch` — no SDK needed. Requests use a free model with an automatic
 * fallback list (free models are frequently rate-limited upstream, so if the
 * first is unavailable OpenRouter routes to the next). The key is read from
 * `OPENROUTER_API_KEY` and never leaves the server.
 */

import { getSiteUrl, SITE_NAME } from "@/lib/site";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

/**
 * Free models tried in order. The first that isn't rate-limited/unavailable
 * answers. All are strong instruction-followers suited to writing tasks. The
 * primary can be overridden with `OPENROUTER_MODEL`.
 *
 * NOTE: OpenRouter caps the `models` fallback array at 3 entries, so this list
 * (and any override) is sliced to 3.
 */
const FALLBACK_MODELS = [
  "openai/gpt-oss-120b:free",
  "openai/gpt-oss-20b:free",
  "meta-llama/llama-3.3-70b-instruct:free",
];

function models(): string[] {
  const override = process.env.OPENROUTER_MODEL?.trim();
  if (override) {
    // Keep the override first, then the defaults as fallbacks (deduped, max 3).
    return [override, ...FALLBACK_MODELS.filter((m) => m !== override)].slice(0, 3);
  }
  return FALLBACK_MODELS;
}

/** Whether an API key is configured. The UI hides AI features when this is false. */
export function isAIConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

export class AIError extends Error {}

interface GenerateOptions {
  /** High-level instruction describing the assistant's role for this call. */
  system: string;
  /** The user content to act on. */
  prompt: string;
  /** Caps the response length. Defaults to a modest budget. */
  maxOutputTokens?: number;
  /** 0 = deterministic, 1 = creative. Defaults to 0.7. */
  temperature?: number;
}

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string; code?: number };
}

/**
 * Send a single-turn prompt to OpenRouter and return the plain-text completion.
 * Throws {@link AIError} with a user-safe message on any failure so callers can
 * surface it via an ActionResult.
 */
export async function generateText({
  system,
  prompt,
  maxOutputTokens = 1024,
  temperature = 0.7,
}: GenerateOptions): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new AIError("The AI assistant isn't configured on this server.");
  }

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        // Optional attribution headers used by OpenRouter for app rankings.
        "HTTP-Referer": getSiteUrl(),
        "X-Title": SITE_NAME,
      },
      cache: "no-store",
      body: JSON.stringify({
        models: models(),
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        temperature,
        max_tokens: maxOutputTokens,
      }),
    });
  } catch {
    throw new AIError("Couldn't reach the AI service. Check your connection.");
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new AIError("The AI assistant is misconfigured (invalid API key).");
    }
    if (res.status === 429) {
      throw new AIError("The free AI models are busy right now. Try again shortly.");
    }
    throw new AIError("The AI service returned an error. Try again.");
  }

  const data = (await res.json()) as ChatResponse;

  // OpenRouter can return a 200 with an error body when every fallback fails.
  if (data.error) {
    if (data.error.code === 429) {
      throw new AIError("The free AI models are busy right now. Try again shortly.");
    }
    throw new AIError("The AI service returned an error. Try again.");
  }

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new AIError("The AI returned an empty response. Try again.");
  }

  return text;
}
