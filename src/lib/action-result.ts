import { z } from "zod";

/**
 * Discriminated result type returned by every Server Action. Actions never
 * throw across the server/client boundary — they return a structured result so
 * the UI can branch on `success` and surface field-level validation errors.
 */
export type FieldErrors = Record<string, string[]>;

export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: FieldErrors };

export function ok<T = undefined>(data?: T): ActionResult<T> {
  return { success: true, data: data as T };
}

export function fail(error: string, fieldErrors?: FieldErrors): ActionResult<never> {
  return { success: false, error, fieldErrors };
}

/** Convert a ZodError into a failed ActionResult with per-field messages. */
export function failFromZod(error: z.ZodError): ActionResult<never> {
  return {
    success: false,
    error: "Validation failed",
    fieldErrors: z.flattenError(error).fieldErrors,
  };
}
