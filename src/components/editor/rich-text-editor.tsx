"use client";

import { useCallback, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo,
  Sparkles,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { uploadFiles } from "@/lib/uploadthing";
import { improveText } from "@/actions/ai";

interface RichTextEditorProps {
  value?: JSONContent;
  onChange?: (content: JSONContent) => void;
  placeholder?: string;
  className?: string;
  /** Show the "Improve with AI" toolbar action (Gemini configured). */
  aiEnabled?: boolean;
}

/** Upload an image file via UploadThing and insert it at `pos` in the doc. */
async function uploadAndInsertImage(
  view: EditorView,
  file: File,
  pos: number,
) {
  if (!file.type.startsWith("image/")) {
    toast.error("Only image files can be uploaded.");
    return;
  }

  const toastId = toast.loading("Uploading image…");
  try {
    const res = await uploadFiles("imageUploader", { files: [file] });
    const url = res?.[0]?.ufsUrl;
    if (!url) throw new Error("Upload did not return a URL.");

    const { schema } = view.state;
    const node = schema.nodes.image.create({ src: url });
    view.dispatch(view.state.tr.insert(pos, node));
    toast.success("Image added", { id: toastId });
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Upload failed", {
      id: toastId,
    });
  }
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your story…",
  className,
  aiEnabled = false,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isImproving, setIsImproving] = useState(false);

  const editor = useEditor({
    // Required for Next.js SSR to avoid hydration mismatches.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          HTMLAttributes: {
            rel: "noopener noreferrer nofollow",
            target: "_blank",
          },
        },
      }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: value ?? "",
    editorProps: {
      attributes: {
        class: cn(
          "tiptap prose prose-neutral dark:prose-invert max-w-none",
          "min-h-[320px] px-4 py-4 focus:outline-none",
        ),
      },
      // Paste an image straight from the clipboard.
      handlePaste(view, event) {
        const file = Array.from(event.clipboardData?.files ?? []).find((f) =>
          f.type.startsWith("image/"),
        );
        if (!file) return false;
        event.preventDefault();
        void uploadAndInsertImage(view, file, view.state.selection.from);
        return true;
      },
      // Drag-and-drop an image file into the editor.
      handleDrop(view, event, _slice, moved) {
        if (moved) return false;
        const file = Array.from(event.dataTransfer?.files ?? []).find((f) =>
          f.type.startsWith("image/"),
        );
        if (!file) return false;
        event.preventDefault();
        const pos =
          view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ??
          view.state.selection.from;
        void uploadAndInsertImage(view, file, pos);
        return true;
      },
    },
    onUpdate({ editor }) {
      onChange?.(editor.getJSON());
    },
  });

  // Toolbar image button → hidden file input → upload at current cursor.
  const handleToolbarImage = useCallback(
    async (file: File) => {
      if (!editor) return;
      setIsUploading(true);
      try {
        await uploadAndInsertImage(
          editor.view,
          file,
          editor.state.selection.from,
        );
      } finally {
        setIsUploading(false);
      }
    },
    [editor],
  );

  const setLink = useCallback(() => {
    if (!editor) return;
    if (editor.isActive("link")) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Enter URL", previous ?? "https://");
    if (url === null) return; // cancelled
    if (url === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  // Rewrite the currently selected prose via Gemini and swap it in place.
  const improveSelection = useCallback(async () => {
    if (!editor || isImproving) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, " ").trim();
    if (!selected) {
      toast.error("Select some text to improve first.");
      return;
    }

    setIsImproving(true);
    const toastId = toast.loading("Improving with AI…");
    try {
      const res = await improveText({ text: selected, mode: "improve" });
      if (!res.success) {
        toast.error(res.error, { id: toastId });
        return;
      }
      editor
        .chain()
        .focus()
        .insertContentAt({ from, to }, res.data.text)
        .run();
      toast.success("Text improved", { id: toastId });
    } finally {
      setIsImproving(false);
    }
  }, [editor, isImproving]);

  if (!editor) {
    return (
      <div className="flex min-h-[380px] items-center justify-center rounded-lg border bg-card">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-card focus-within:ring-2 focus-within:ring-ring/40">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1.5">
        <ToolbarButton
          label="Bold"
          icon={Bold}
          isActive={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          label="Italic"
          icon={Italic}
          isActive={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          label="Underline"
          icon={UnderlineIcon}
          isActive={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />
        <ToolbarButton
          label="Strikethrough"
          icon={Strikethrough}
          isActive={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />

        <ToolbarDivider />

        <ToolbarButton
          label="Heading 1"
          icon={Heading1}
          isActive={editor.isActive("heading", { level: 1 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        />
        <ToolbarButton
          label="Heading 2"
          icon={Heading2}
          isActive={editor.isActive("heading", { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        />
        <ToolbarButton
          label="Heading 3"
          icon={Heading3}
          isActive={editor.isActive("heading", { level: 3 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
        />

        <ToolbarDivider />

        <ToolbarButton
          label="Bullet list"
          icon={List}
          isActive={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          label="Numbered list"
          icon={ListOrdered}
          isActive={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          label="Quote"
          icon={Quote}
          isActive={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarButton
          label="Code block"
          icon={Code}
          isActive={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        />
        <ToolbarButton
          label="Divider"
          icon={Minus}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        />

        <ToolbarDivider />

        <ToolbarButton
          label="Link"
          icon={Link2}
          isActive={editor.isActive("link")}
          onClick={setLink}
        />
        <ToolbarButton
          label="Insert image"
          icon={isUploading ? Loader2 : ImageIcon}
          iconClassName={isUploading ? "animate-spin" : undefined}
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        />

        <ToolbarDivider />

        <ToolbarButton
          label="Undo"
          icon={Undo}
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        />
        <ToolbarButton
          label="Redo"
          icon={Redo}
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        />

        {aiEnabled ? (
          <>
            <ToolbarDivider />
            <ToolbarButton
              label="Improve selection with AI"
              icon={isImproving ? Loader2 : Sparkles}
              iconClassName={isImproving ? "animate-spin" : undefined}
              disabled={isImproving}
              onClick={() => void improveSelection()}
            />
          </>
        ) : null}
      </div>

      <EditorContent editor={editor} className={className} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleToolbarImage(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

interface ToolbarButtonProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  iconClassName?: string;
}

function ToolbarButton({
  label,
  icon: Icon,
  onClick,
  isActive,
  disabled,
  iconClassName,
}: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={label}
      className={cn(
        "size-8 text-muted-foreground hover:text-foreground",
        isActive && "bg-accent text-accent-foreground",
      )}
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      aria-pressed={isActive}
    >
      <Icon className={cn("size-4", iconClassName)} />
    </Button>
  );
}

function ToolbarDivider() {
  return <Separator orientation="vertical" className="mx-1 h-6" />;
}
