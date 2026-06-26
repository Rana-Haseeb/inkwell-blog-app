"use client";

import { useMemo, useState } from "react";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";

import type { CommentDTO } from "@/lib/dto";
import { createComment, updateComment } from "@/actions/comments";
import { CommentForm } from "./comment-form";
import { CommentItem } from "./comment-item";

interface CommentsSectionProps {
  postId: string;
  initialComments: CommentDTO[];
  isAuthenticated: boolean;
  currentUserId: string | null;
}

export function CommentsSection({
  postId,
  initialComments,
  isAuthenticated,
  currentUserId,
}: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentDTO[]>(initialComments);

  // Group comments by parent so the tree can be rendered recursively.
  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, CommentDTO[]>();
    for (const comment of comments) {
      const key = comment.parentId ?? null;
      const bucket = map.get(key);
      if (bucket) bucket.push(comment);
      else map.set(key, [comment]);
    }
    return map;
  }, [comments]);

  async function addComment(
    content: string,
    parentId: string | null,
  ): Promise<boolean> {
    const res = await createComment({
      postId,
      content,
      parentId: parentId ?? undefined,
    });

    if (res.success) {
      setComments((prev) => [...prev, res.data]);
      return true;
    }

    toast.error(res.error);
    return false;
  }

  async function editComment(
    commentId: string,
    content: string,
  ): Promise<boolean> {
    const res = await updateComment({ commentId, content });

    if (res.success) {
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? res.data : c)),
      );
      toast.success("Comment updated");
      return true;
    }

    toast.error(res.error);
    return false;
  }

  const roots = childrenByParent.get(null) ?? [];

  return (
    <section className="space-y-6">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <MessageSquare className="size-5" />
        Comments
        <span className="text-base font-normal text-muted-foreground">
          ({comments.length})
        </span>
      </h2>

      {isAuthenticated ? (
        <CommentForm
          onSubmit={(content) => addComment(content, null)}
          placeholder="Share your thoughts…"
          submitLabel="Post comment"
        />
      ) : (
        <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          Sign in to join the conversation.
        </p>
      )}

      <div className="space-y-6">
        {roots.length > 0 ? (
          roots.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              childrenByParent={childrenByParent}
              onReply={(content, parentId) => addComment(content, parentId)}
              onEdit={editComment}
              isAuthenticated={isAuthenticated}
              currentUserId={currentUserId}
              depth={0}
            />
          ))
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No comments yet. Be the first to share your thoughts!
          </p>
        )}
      </div>
    </section>
  );
}
