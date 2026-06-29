import { z } from "zod";

/**
 * Inputs for the AI writing-assistant actions. Lengths are capped so a single
 * request can't balloon the prompt (and the token bill). The editor truncates
 * before sending, but these are the hard server-side limits.
 */

const MAX_CONTENT = 12_000;
const MAX_SELECTION = 6_000;

export const improveTextSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Select some text to improve.")
    .max(MAX_SELECTION, "That selection is too long for the AI assistant."),
  /** How the assistant should transform the text. */
  mode: z.enum(["improve", "shorten", "expand", "fix"]).default("improve"),
});

/** Shared field: the draft's plain-text body used as context. */
const contentField = z
  .string()
  .trim()
  .min(1, "Add some content first so the AI has something to work with.")
  .max(MAX_CONTENT);

const titleField = z.string().trim().max(200).optional();

export const generateTitleSchema = z.object({
  content: contentField,
});

export const generateSummarySchema = z.object({
  content: contentField,
  title: titleField,
});

export const generateTagsSchema = z.object({
  content: contentField,
  title: titleField,
});

export type ImproveTextInput = z.input<typeof improveTextSchema>;
