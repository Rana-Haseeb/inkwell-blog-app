import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PostEditorForm } from "@/components/editor/post-editor-form";
import { isAIConfigured } from "@/lib/openrouter";

export default function CreatePostPage() {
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
        <h1 className="text-2xl font-semibold tracking-tight">New post</h1>
      </div>

      <PostEditorForm mode="create" aiEnabled={isAIConfigured()} />
    </div>
  );
}
