import { auth } from "@/auth";

/** Returns the authenticated session user, or `null` for guests. */
export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}
