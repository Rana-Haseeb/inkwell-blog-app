"use client";

import { useState } from "react";
import { Reply } from "lucide-react";

import type { CommentDTO } from "@/lib/dto";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { CommentForm } from "./comment-form";

interface CommentItemProps {
  comment: CommentDTO;
  childrenByParent: Map<string | null, CommentDTO[]>;
  onReply: (content: string, parentId: string) => Promise<boolean>;
  isAuthenticated: boolean;
  depth: number;
}

const MAX_INDENT_DEPTH = 4;

export function CommentItem({
  comment,
  childrenByParent,
  onReply,
  isAuthenticated,
  depth,
}: CommentItemProps) {
  const [showReply, setShowReply] = useState(false);
  const replies = childrenByParent.get(comment.id) ?? [];

  const initials = (comment.author.name ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex gap-3">
      <Avatar className="size-8 shrink-0">
        {comment.author.image ? (
          <AvatarImage src={comment.author.image} alt={comment.author.name ?? "User"} />
        ) : null}
        <AvatarFallback className="text-xs">{initials}</AvatarFallback>
      </Avatar>

      <div className="flex-1 space-y-2">
        <div className="rounded-lg bg-muted/50 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">
              {comment.author.name ?? "Anonymous"}
            </span>
            <span className="text-xs text-muted-foreground">
              {timeAgo(comment.createdAt)}
            </span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
            {comment.content}
          </p>
        </div>

        {isAuthenticated ? (
          <Button
            variant="ghost"
            size="xs"
            className="h-6 gap-1 px-2 text-xs text-muted-foreground"
            onClick={() => setShowReply((v) => !v)}
          >
            <Reply className="size-3" />
            Reply
          </Button>
        ) : null}

        {showReply ? (
          <CommentForm
            compact
            autoFocus
            placeholder={`Reply to ${comment.author.name ?? "this comment"}…`}
            submitLabel="Reply"
            onSubmit={async (content) => {
              const ok = await onReply(content, comment.id);
              if (ok) setShowReply(false);
              return ok;
            }}
          />
        ) : null}

        {replies.length > 0 ? (
          <div
            className={
              depth < MAX_INDENT_DEPTH
                ? "mt-3 space-y-4 border-l pl-4"
                : "mt-3 space-y-4"
            }
          >
            {replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                childrenByParent={childrenByParent}
                onReply={onReply}
                isAuthenticated={isAuthenticated}
                depth={depth + 1}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
