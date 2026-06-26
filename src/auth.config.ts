import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Edge-safe NextAuth configuration.
 *
 * This file is imported by `middleware.ts`, which runs on the Edge runtime, so
 * it must NOT pull in anything Node-only (Prisma, bcrypt, the `pg` driver).
 * The Credentials provider and the DB-backed callbacks live in `auth.ts`
 * instead, which spreads this config and runs in the Node runtime.
 */

/** Paths that require an authenticated session. (Admin role is additionally
 *  enforced in the /admin layout, which runs on the Node runtime.) */
const PROTECTED_PREFIXES = ["/dashboard", "/admin"];

export const authConfig = {
  // Auth.js v5 reads AUTH_SECRET by default; this project uses NEXTAUTH_SECRET.
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  callbacks: {
    /**
     * Route protection for the middleware. Returning `false` for a protected
     * path makes NextAuth redirect the guest to the `signIn` page; public feed
     * pages fall through and stay accessible to everyone.
     */
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const isProtected = PROTECTED_PREFIXES.some((prefix) =>
        nextUrl.pathname.startsWith(prefix),
      );

      if (isProtected) {
        return isLoggedIn;
      }

      return true;
    },
  },
} satisfies NextAuthConfig;

export default authConfig;
