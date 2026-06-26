"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  Heart,
  MessageSquare,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deletePost, setPostPublished } from "@/actions/posts";

export interface DashboardPost {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  viewCount: number;
  createdAt: Date;
  counts: { likes: number; comments: number };
}

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function PostsTable({ posts }: { posts: DashboardPost[] }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            <TableHead>Title</TableHead>
            <TableHead className="w-[130px]">Status</TableHead>
            <TableHead className="w-[90px] text-right">Views</TableHead>
            <TableHead className="w-[90px] text-right">Likes</TableHead>
            <TableHead className="w-[110px] text-right">Comments</TableHead>
            <TableHead className="w-[120px]">Created</TableHead>
            <TableHead className="w-[110px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {posts.map((post) => (
            <PostRow key={post.id} post={post} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function PostRow({ post }: { post: DashboardPost }) {
  const router = useRouter();
  const [published, setPublished] = useState(post.published);
  const [isToggling, startToggle] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleToggle(next: boolean) {
    setPublished(next); // optimistic
    startToggle(async () => {
      const res = await setPostPublished({ id: post.id, published: next });
      if (res.success) {
        toast.success(next ? "Post published" : "Moved to drafts");
        router.refresh();
      } else {
        setPublished(!next); // revert
        toast.error(res.error);
      }
    });
  }

  function handleDelete() {
    startDelete(async () => {
      const res = await deletePost({ id: post.id });
      if (res.success) {
        toast.success("Post deleted");
        setConfirmOpen(false);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <TableRow>
      <TableCell className="font-medium">
        <Link
          href={`/dashboard/edit/${post.id}`}
          className="line-clamp-1 hover:underline"
        >
          {post.title}
        </Link>
      </TableCell>

      <TableCell>
        <div className="flex items-center gap-2">
          <Switch
            checked={published}
            disabled={isToggling}
            onCheckedChange={handleToggle}
            aria-label="Toggle published"
          />
          <Badge variant={published ? "default" : "secondary"}>
            {published ? "Published" : "Draft"}
          </Badge>
        </div>
      </TableCell>

      <TableCell className="text-right tabular-nums">
        <span className="inline-flex items-center justify-end gap-1 text-muted-foreground">
          <Eye className="size-3.5" />
          {post.viewCount}
        </span>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <span className="inline-flex items-center justify-end gap-1 text-muted-foreground">
          <Heart className="size-3.5" />
          {post.counts.likes}
        </span>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <span className="inline-flex items-center justify-end gap-1 text-muted-foreground">
          <MessageSquare className="size-3.5" />
          {post.counts.comments}
        </span>
      </TableCell>

      <TableCell className="text-sm text-muted-foreground">
        {dateFmt.format(post.createdAt)}
      </TableCell>

      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button
            render={<Link href={`/dashboard/edit/${post.id}`} />}
            variant="ghost"
            size="icon"
            aria-label="Edit post"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            aria-label="Delete post"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this post?</AlertDialogTitle>
              <AlertDialogDescription>
                &ldquo;{post.title}&rdquo; and its likes, bookmarks, and comments
                will be permanently removed. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete();
                }}
                disabled={isDeleting}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {isDeleting ? "Deleting…" : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}
