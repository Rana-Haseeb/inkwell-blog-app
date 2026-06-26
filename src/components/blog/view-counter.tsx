"use client";

import { useEffect } from "react";

import { incrementPostView } from "@/actions/posts";

/**
 * Fires a single view increment on mount. A per-session sessionStorage guard
 * prevents double-counting from React Strict Mode's double-invoke in dev and
 * from refreshes within the same session.
 */
export function ViewCounter({ postId }: { postId: string }) {
  useEffect(() => {
    const key = `viewed:${postId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void incrementPostView({ postId });
  }, [postId]);

  return null;
}
