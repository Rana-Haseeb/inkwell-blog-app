import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function PostNotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileQuestion className="size-6" />
      </div>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Post not found</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          This story may have been unpublished, deleted, or never existed.
        </p>
      </div>
      <Button render={<Link href="/blog" />}>Browse all stories</Button>
    </div>
  );
}
