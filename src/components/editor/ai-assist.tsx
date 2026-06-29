"use client";

import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  generateSummary,
  generateTags,
  generateTitle,
} from "@/actions/ai";

/** Minimum characters of combined title + body before an AI action runs. */
const MIN_CONTENT = 20;

interface BaseProps {
  /** Returns the current draft body as plain text. */
  getContent: () => string;
  /** Returns the current title. */
  getTitle: () => string;
  disabled?: boolean;
}

interface AIContext {
  /** Body if present, otherwise the title — never empty. */
  content: string;
  /** Current title (may be empty). */
  title: string;
  /** Title + body, for tasks that benefit from both. */
  combined: string;
}

/**
 * Shared guard: gather the available context (title and/or body). The title
 * counts, so the assistant works from a title alone — useful before any body
 * is written. Toasts and returns null when there's too little to work with.
 */
function ensureContext(
  getContent: () => string,
  getTitle: () => string,
): AIContext | null {
  const body = getContent().trim();
  const title = getTitle().trim();
  const combined = [title, body].filter(Boolean).join("\n\n");
  if (combined.length < MIN_CONTENT) {
    toast.error("Add a title or write a bit more first — the AI needs something to work with.");
    return null;
  }
  return { content: body.length > 0 ? body : title, title, combined };
}

// ---------------------------------------------------------------------------
// Title — suggestions shown in a dropdown
// ---------------------------------------------------------------------------

export function GenerateTitleButton({
  getContent,
  getTitle,
  onPick,
  disabled,
}: BaseProps & { onPick: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [titles, setTitles] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    if (next) {
      const ctx = ensureContext(getContent, getTitle);
      if (!ctx) return; // don't open the menu
      setTitles([]);
      startTransition(async () => {
        // Use title + body so suggestions can also refine an existing title.
        const res = await generateTitle({ content: ctx.combined });
        if (res.success) {
          setTitles(res.data.titles);
        } else {
          toast.error(res.error);
          setOpen(false);
        }
      });
    }
    setOpen(next);
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button type="button" variant="outline" size="sm" disabled={disabled} />
        }
      >
        <Sparkles className="size-3.5" />
        Suggest
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>AI title ideas</DropdownMenuLabel>
        {isPending ? (
          <div className="flex items-center gap-2 px-1.5 py-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Thinking…
          </div>
        ) : titles.length > 0 ? (
          titles.map((title, i) => (
            <DropdownMenuItem
              key={i}
              className="whitespace-normal"
              onClick={() => {
                onPick(title);
                setOpen(false);
              }}
            >
              {title}
            </DropdownMenuItem>
          ))
        ) : (
          <div className="px-1.5 py-3 text-sm text-muted-foreground">
            No suggestions.
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ---------------------------------------------------------------------------
// Summary — generate and apply directly
// ---------------------------------------------------------------------------

export function GenerateSummaryButton({
  getContent,
  getTitle,
  onResult,
  disabled,
}: BaseProps & { onResult: (summary: string) => void }) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    const ctx = ensureContext(getContent, getTitle);
    if (!ctx) return;
    startTransition(async () => {
      const res = await generateSummary({ content: ctx.content, title: ctx.title || undefined });
      if (res.success) {
        onResult(res.data.summary);
        toast.success("Summary generated.");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={disabled || isPending}
    >
      {isPending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Sparkles className="size-3.5" />
      )}
      Write with AI
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Tags — generate and merge with existing
// ---------------------------------------------------------------------------

export function SuggestTagsButton({
  getContent,
  getTitle,
  onResult,
  disabled,
}: BaseProps & { onResult: (tags: string[]) => void }) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    const ctx = ensureContext(getContent, getTitle);
    if (!ctx) return;
    startTransition(async () => {
      const res = await generateTags({ content: ctx.content, title: ctx.title || undefined });
      if (res.success) {
        onResult(res.data.tags);
        toast.success("Tags suggested.");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={disabled || isPending}
    >
      {isPending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Sparkles className="size-3.5" />
      )}
      Suggest tags
    </Button>
  );
}
