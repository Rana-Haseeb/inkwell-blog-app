"use client";

import { useEffect, useState } from "react";
import { List } from "lucide-react";

import type { HeadingItem } from "@/lib/utils/content";
import { cn } from "@/lib/utils";

/**
 * "On this page" navigation built from the post's headings. The heading `id`s
 * are computed server-side; here we assign them to the rendered DOM nodes (the
 * read-only editor renders client-side, so we wait for it via MutationObserver)
 * and track the active section with an IntersectionObserver.
 */
export function TableOfContents({ headings }: { headings: HeadingItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (headings.length === 0) return;

    let sectionObserver: IntersectionObserver | undefined;

    const wire = (): boolean => {
      const els = Array.from(
        document.querySelectorAll<HTMLElement>(".tiptap :is(h1, h2, h3)"),
      );
      if (els.length === 0) return false;

      // Assign the server-computed ids in document order.
      els.forEach((el, i) => {
        if (headings[i]) {
          el.id = headings[i].id;
          el.style.scrollMarginTop = "5rem";
        }
      });

      sectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActiveId(entry.target.id);
          }
        },
        { rootMargin: "0px 0px -75% 0px", threshold: 0 },
      );
      els.forEach((el) => sectionObserver?.observe(el));
      return true;
    };

    if (wire()) return () => sectionObserver?.disconnect();

    // Content not in the DOM yet — wait for the editor to render it.
    const mo = new MutationObserver(() => {
      if (wire()) mo.disconnect();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      sectionObserver?.disconnect();
    };
  }, [headings]);

  if (headings.length < 2) return null;

  function handleClick(e: React.MouseEvent, id: string) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${id}`);
    }
  }

  return (
    <nav className="rounded-lg border bg-muted/30 p-4">
      <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold">
        <List className="size-4" />
        On this page
      </p>
      <ul className="space-y-1 text-sm">
        {headings.map((h) => (
          <li key={h.id} style={{ paddingLeft: `${(h.level - 1) * 0.75}rem` }}>
            <a
              href={`#${h.id}`}
              onClick={(e) => handleClick(e, h.id)}
              className={cn(
                "block py-0.5 text-muted-foreground transition-colors hover:text-foreground",
                activeId === h.id && "font-medium text-primary",
              )}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
