"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";

import { cn } from "@/lib/utils";
import { getTiptapExtensions } from "@/lib/tiptap";

/**
 * Renders a stored TipTap document as read-only, beautifully typeset content.
 * Using a non-editable editor (instead of `dangerouslySetInnerHTML`) keeps
 * rendering safe and identical to what was authored.
 */
export function PostContent({
  content,
  className,
}: {
  content: JSONContent;
  className?: string;
}) {
  const editor = useEditor({
    editable: false,
    immediatelyRender: false,
    extensions: getTiptapExtensions(),
    content,
    editorProps: {
      attributes: {
        class: cn(
          "tiptap prose prose-neutral dark:prose-invert max-w-none",
          "prose-headings:font-semibold prose-img:rounded-lg prose-a:text-primary",
          className,
        ),
      },
    },
  });

  if (!editor) {
    return (
      <div className="prose prose-neutral dark:prose-invert max-w-none animate-pulse">
        <div className="mb-3 h-4 w-full rounded bg-muted" />
        <div className="mb-3 h-4 w-11/12 rounded bg-muted" />
        <div className="h-4 w-4/5 rounded bg-muted" />
      </div>
    );
  }

  return <EditorContent editor={editor} />;
}
