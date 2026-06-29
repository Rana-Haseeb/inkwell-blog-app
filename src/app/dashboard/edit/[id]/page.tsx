import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { JSONContent } from "@tiptap/core";
import { ArrowLeft } from "lucide-react";

import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { PostEditorForm } from "@/components/editor/post-editor-form";
import { isAIConfigured } from "@/lib/openrouter";

const EMPTY_DOC: JSONContent = { type: "doc", content: [] };

function parseContent(raw: string): JSONContent {
  try {
    const parsed = JSON.parse(raw) as JSONContent;
    return parsed?.type === "doc" ? parsed : EMPTY_DOC;
  } catch {
    return EMPTY_DOC;
  }
}

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const post = await prisma.post.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      summary: true,
      coverImage: true,
      content: true,
      published: true,
      authorId: true,
      tags: { select: { name: true }, orderBy: { name: "asc" } },
    },
  });

  if (!post) {
    notFound();
  }

  // Only the author or an ADMIN may edit.
  if (post.authorId !== user.id && user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Button
          render={<Link href="/dashboard" />}
          variant="ghost"
          size="sm"
          className="-ml-2"
        >
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Edit post</h1>
      </div>

      <PostEditorForm
        mode="edit"
        aiEnabled={isAIConfigured()}
        initialPost={{
          id: post.id,
          title: post.title,
          summary: post.summary,
          coverImage: post.coverImage,
          content: parseContent(post.content),
          published: post.published,
          tags: post.tags.map((t) => t.name),
        }}
      />
    </div>
  );
}
