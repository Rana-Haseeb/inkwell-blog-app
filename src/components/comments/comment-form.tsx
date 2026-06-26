"use client";

import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface CommentFormProps {
  /** Returns true when the comment was accepted, so the field can clear. */
  onSubmit: (content: string) => Promise<boolean>;
  placeholder?: string;
  submitLabel?: string;
  compact?: boolean;
  autoFocus?: boolean;
}

export function CommentForm({
  onSubmit,
  placeholder = "Add a comment…",
  submitLabel = "Comment",
  compact = false,
  autoFocus = false,
}: CommentFormProps) {
  const [content, setContent] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    const trimmed = content.trim();
    if (!trimmed) return;

    startTransition(async () => {
      const ok = await onSubmit(trimmed);
      if (ok) setContent("");
    });
  }

  return (
    <div className="space-y-2">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder}
        rows={compact ? 2 : 3}
        maxLength={2000}
        autoFocus={autoFocus}
        onKeyDown={(e) => {
          // Cmd/Ctrl + Enter submits.
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            handleSubmit();
          }
        }}
      />
      <div className="flex justify-end">
        <Button
          size={compact ? "sm" : "default"}
          onClick={handleSubmit}
          disabled={isPending || content.trim().length === 0}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
