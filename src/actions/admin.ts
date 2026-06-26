"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { setUserRoleSchema, userTargetSchema } from "@/lib/validations/post";

type AdminGuard =
  | { ok: false; error: string }
  | { ok: true; user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> };

/** Resolve the current user and assert they are an admin. */
async function requireAdmin(): Promise<AdminGuard> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  if (user.role !== "ADMIN") {
    return { ok: false, error: "Admin access required." };
  }
  return { ok: true, user };
}

// ---------------------------------------------------------------------------
// setUserRole
// ---------------------------------------------------------------------------

export async function setUserRole(
  input: unknown,
): Promise<ActionResult<{ userId: string; role: "USER" | "ADMIN" }>> {
  const guard = await requireAdmin();
  if (!guard.ok) return fail(guard.error);

  const parsed = setUserRoleSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { userId, role } = parsed.data;

  // Prevent admins from changing their own role (avoids accidental lockout).
  if (userId === guard.user.id) {
    return fail("You can't change your own role.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!target) return fail("User not found.");

  await prisma.user.update({ where: { id: userId }, data: { role } });

  revalidatePath("/admin/users");
  return ok({ userId, role });
}

// ---------------------------------------------------------------------------
// deleteUser
// ---------------------------------------------------------------------------

export async function deleteUser(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const guard = await requireAdmin();
  if (!guard.ok) return fail(guard.error);

  const parsed = userTargetSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { userId } = parsed.data;

  if (userId === guard.user.id) {
    return fail("You can't delete your own account here.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!target) return fail("User not found.");

  // Cascades remove the user's posts, comments, likes, bookmarks, follows,
  // and notifications via the schema's onDelete: Cascade rules.
  await prisma.user.delete({ where: { id: userId } });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return ok({ id: userId });
}
