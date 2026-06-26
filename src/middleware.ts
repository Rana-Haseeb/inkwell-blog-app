import NextAuth from "next-auth";

import authConfig from "@/auth.config";

/**
 * Edge middleware. It only imports the edge-safe `authConfig` (no Prisma,
 * bcrypt, or pg), so route protection runs at the edge without bundling
 * Node-only code. The `authorized` callback in `authConfig` decides access and
 * redirects guests on protected creator paths to the sign-in page.
 */
export default NextAuth(authConfig).auth;

export const config = {
  /**
   * Guard the creator surface (`/dashboard`, `/dashboard/create`,
   * `/dashboard/edit`, and any nested routes). Public feed pages are not
   * matched here, so they remain accessible to unauthenticated guests.
   */
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
