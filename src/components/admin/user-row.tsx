"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { setUserRole, deleteUser } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

interface UserRowProps {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    role: "USER" | "ADMIN";
    postCount: number;
    createdAt: string;
  };
  isSelf: boolean;
}

export function UserRow({ user, isSelf }: UserRowProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const initials = (user.name ?? user.email ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function toggleRole() {
    const nextRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    startTransition(async () => {
      const res = await setUserRole({ userId: user.id, role: nextRole });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`${user.name ?? "User"} is now ${nextRole.toLowerCase()}.`);
      router.refresh();
    });
  }

  function remove() {
    if (
      !window.confirm(
        `Delete ${user.name ?? user.email}? This removes all their posts and comments. This cannot be undone.`,
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deleteUser({ userId: user.id });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success("User deleted.");
      router.refresh();
    });
  }

  return (
    <tr className="hover:bg-muted/30">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            {user.image ? (
              <AvatarImage src={user.image} alt={user.name ?? "User"} />
            ) : null}
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {user.name ?? "Unnamed"}
              {isSelf ? (
                <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>
              ) : null}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
          {user.role}
        </Badge>
      </td>
      <td className="hidden px-4 py-3 tabular-nums text-muted-foreground sm:table-cell">
        {user.postCount}
      </td>
      <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
        {new Date(user.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleRole}
            disabled={isPending || isSelf}
            title={isSelf ? "You can't change your own role" : undefined}
          >
            {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {user.role === "ADMIN" ? "Demote" : "Promote"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={remove}
            disabled={isPending || isSelf}
            aria-label="Delete user"
            title={isSelf ? "You can't delete yourself" : "Delete user"}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
