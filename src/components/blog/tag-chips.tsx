import Link from "next/link";

import type { TagDTO } from "@/lib/dto";
import { cn } from "@/lib/utils";

/** Renders post tags as small links to their filter page. */
export function TagChips({
  tags,
  className,
}: {
  tags: TagDTO[];
  className?: string;
}) {
  if (tags.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((tag) => (
        <Link
          key={tag.id}
          href={`/blog/tag/${tag.slug}`}
          className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          #{tag.name}
        </Link>
      ))}
    </div>
  );
}
