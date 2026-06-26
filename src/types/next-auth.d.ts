import type { DefaultSession } from "next-auth";

import type { Role } from "@/generated/prisma/client";

/**
 * Module augmentation so the custom database attributes (`id`, `role`) are
 * type-safe everywhere a session, user, or JWT is consumed — on both the
 * client (`useSession`) and the server (`auth()`).
 */
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    picture?: string | null;
  }
}

// `next-auth/jwt` is a barrel re-export of `@auth/core/jwt`, which is what the
// callbacks actually resolve `JWT` from — so augment it directly too.
declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    role: Role;
    picture?: string | null;
  }
}
