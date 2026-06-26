import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";

import authConfig from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";

/**
 * Full NextAuth setup (Node runtime).
 *
 * Spreads the edge-safe `authConfig` and layers on the Node-only bits: the
 * Credentials provider (needs bcrypt + Prisma) and the DB-backed callbacks
 * that thread `id`, `role`, and `image` through the JWT and session.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // Validate shape before touching the database.
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { email } });

        // No such user, or an OAuth-only account (no password set).
        if (!user || !user.passwordHash) {
          return null;
        }

        const passwordMatches = await compare(password, user.passwordHash);
        if (!passwordMatches) {
          return null;
        }

        // Returned object becomes the `user` argument of the jwt callback.
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,

    /**
     * For Google sign-ins, persist (or refresh) the user in our own `User`
     * table. Password is left null — that's exactly why `passwordHash` is
     * nullable in the schema.
     */
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user.email) return false;

        await prisma.user.upsert({
          where: { email: user.email },
          update: {
            name: user.name ?? undefined,
            image: user.image ?? undefined,
          },
          create: {
            email: user.email,
            name: user.name,
            image: user.image,
            role: "USER",
          },
        });
      }

      return true;
    },

    /**
     * Hydrate the token from the database on sign-in so every session — whether
     * via Credentials or Google — carries the same custom attributes.
     */
    async jwt({ token, user, trigger }) {
      // Refresh from DB on sign-in AND when the client calls `update()` after
      // a profile edit — this keeps name/avatar in the JWT in sync.
      if (user || trigger === "update") {
        const email = user?.email ?? token.email;
        if (email) {
          const dbUser = await prisma.user.findUnique({ where: { email } });
          if (dbUser) {
            token.id = dbUser.id;
            token.role = dbUser.role;
            token.name = dbUser.name;
            token.email = dbUser.email;
            token.picture = dbUser.image;
          }
        }
      }

      return token;
    },

    /** Expose the custom token attributes on the session object. */
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.image = token.picture ?? null;
      }

      return session;
    },
  },
});
