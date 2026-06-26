import type { Metadata } from "next";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";
import { UserRow } from "@/components/admin/user-row";

export const metadata: Metadata = { title: "Admin · Users" };

export default async function AdminUsersPage() {
  const me = await getCurrentUser();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      createdAt: true,
      _count: { select: { posts: true, comments: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Users ({users.length})</h2>
        <p className="text-sm text-muted-foreground">
          Promote or demote roles, or remove accounts.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Posts</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Joined</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => (
              <UserRow
                key={user.id}
                user={{
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  image: user.image,
                  role: user.role,
                  postCount: user._count.posts,
                  createdAt: user.createdAt.toISOString(),
                }}
                isSelf={user.id === me?.id}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
