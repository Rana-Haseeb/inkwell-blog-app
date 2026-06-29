"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { JSONContent } from "@tiptap/core";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { createPost, updatePost } from "@/actions/posts";
import { extractPlainText } from "@/lib/utils/content";
import { RichTextEditor } from "./rich-text-editor";
import { CoverImageUploader } from "./cover-image-uploader";
import { TagInput } from "./tag-input";
import {
  GenerateSummaryButton,
  GenerateTitleButton,
  SuggestTagsButton,
} from "./ai-assist";

export interface PostEditorInitialValues {
  id: string;
  title: string;
  summary: string | null;
  coverImage: string | null;
  content: JSONContent;
  published: boolean;
  tags: string[];
}

interface PostEditorFormProps {
  mode: "create" | "edit";
  initialPost?: PostEditorInitialValues;
  /** Whether the Gemini-powered AI assistant is configured on the server. */
  aiEnabled?: boolean;
}

const EMPTY_DOC: JSONContent = { type: "doc", content: [] };

export function PostEditorForm({
  mode,
  initialPost,
  aiEnabled = false,
}: PostEditorFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [summary, setSummary] = useState(initialPost?.summary ?? "");
  const [coverImage, setCoverImage] = useState<string | null>(
    initialPost?.coverImage ?? null,
  );
  const [content, setContent] = useState<JSONContent>(
    initialPost?.content ?? EMPTY_DOC,
  );
  const [tags, setTags] = useState<string[]>(initialPost?.tags ?? []);
  const [published, setPublished] = useState(initialPost?.published ?? false);

  function handleSubmit() {
    if (title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }

    startTransition(async () => {
      const payload = {
        title: title.trim(),
        summary: summary.trim() || undefined,
        coverImage: coverImage ?? undefined,
        content,
        tags,
        published,
      };

      const result =
        mode === "create"
          ? await createPost(payload)
          : await updatePost({ id: initialPost!.id, ...payload });

      if (result.success) {
        toast.success(
          mode === "create" ? "Post created" : "Post updated",
        );
        router.push("/dashboard");
        router.refresh();
      } else {
        const firstFieldError = result.fieldErrors
          ? Object.values(result.fieldErrors)[0]?.[0]
          : undefined;
        toast.error(firstFieldError ?? result.error);
      }
    });
  }

  // Plain-text view of the editor body, used as context for the AI assistant.
  const getContent = () => extractPlainText(content);

  /** Merge AI-suggested tags into the current set, deduped and capped at 8. */
  function mergeTags(suggested: string[]) {
    setTags((current) => {
      const next = [...current];
      for (const tag of suggested) {
        if (next.length >= 8) break;
        if (!next.some((t) => t.toLowerCase() === tag.toLowerCase())) {
          next.push(tag);
        }
      }
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="title">Title</Label>
          {aiEnabled ? (
            <GenerateTitleButton
              getContent={getContent}
              getTitle={() => title}
              onPick={setTitle}
            />
          ) : null}
        </div>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="An unforgettable title…"
          className="h-12 text-lg font-medium md:text-xl"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="summary">Summary</Label>
          {aiEnabled ? (
            <GenerateSummaryButton
              getContent={getContent}
              getTitle={() => title}
              onResult={setSummary}
            />
          ) : null}
        </div>
        <Textarea
          id="summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="A short teaser shown in the feed (optional)."
          rows={2}
          maxLength={500}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label>Tags</Label>
          {aiEnabled ? (
            <SuggestTagsButton
              getContent={getContent}
              getTitle={() => title}
              onResult={mergeTags}
            />
          ) : null}
        </div>
        <TagInput value={tags} onChange={setTags} />
      </div>

      <div className="space-y-2">
        <Label>Cover image</Label>
        <CoverImageUploader value={coverImage} onChange={setCoverImage} />
      </div>

      <div className="space-y-2">
        <Label>Content</Label>
        <RichTextEditor
          value={content}
          onChange={setContent}
          aiEnabled={aiEnabled}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Switch
              id="published"
              checked={published}
              onCheckedChange={setPublished}
            />
            <div className="space-y-0.5">
              <Label htmlFor="published" className="cursor-pointer">
                {published ? "Published" : "Draft"}
              </Label>
              <p className="text-xs text-muted-foreground">
                {published
                  ? "Visible to everyone in the public feed."
                  : "Only you can see this while it's a draft."}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard")}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={isPending}>
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {mode === "create" ? "Create post" : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
