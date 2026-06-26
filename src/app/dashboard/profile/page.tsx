import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { ChangePasswordForm } from "@/components/dashboard/change-password-form";

export const metadata: Metadata = {
  title: "Edit Profile",
};

export default async function ProfilePage() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      name: true,
      bio: true,
      image: true,
      email: true,
      role: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your personal information and account settings.
        </p>
      </div>

      <ProfileForm
        user={{
          name: user.name,
          bio: user.bio,
          image: user.image,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        }}
      />

      {/* Password section only for credential accounts */}
      {user.passwordHash !== null ? <ChangePasswordForm /> : (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          You signed in with Google — password management is handled by your Google account.
        </div>
      )}
    </div>
  );
}
