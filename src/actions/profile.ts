"use server";

import { revalidatePath } from "next/cache";
import { compare, hash } from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import {
  updateProfileSchema,
  changePasswordSchema,
} from "@/lib/validations/profile";

const BCRYPT_ROUNDS = 12;

export async function updateProfile(
  input: unknown,
): Promise<ActionResult<{ name: string | null; bio: string | null; image: string | null }>> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in.");

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { name, bio, image } = parsed.data;

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name,
      bio: bio ?? null,
      // Only update image when explicitly provided (null = remove, undefined = keep current)
      ...(image !== undefined ? { image: image ?? null } : {}),
    },
    select: { name: true, bio: true, image: true },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");

  return ok(updated);
}

export async function changePassword(
  input: unknown,
): Promise<ActionResult<undefined>> {
  const user = await getCurrentUser();
  if (!user) return fail("You must be signed in.");

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const { currentPassword, newPassword } = parsed.data;

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  if (!dbUser?.passwordHash) {
    return fail(
      "Your account uses Google sign-in and does not have a password.",
    );
  }

  const isMatch = await compare(currentPassword, dbUser.passwordHash);
  if (!isMatch) {
    return fail("Current password is incorrect.", {
      currentPassword: ["Current password is incorrect."],
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(newPassword, BCRYPT_ROUNDS) },
  });

  return ok(undefined);
}
