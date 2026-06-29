import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getInfinitePosts } from "@/actions/posts";
import { Button } from "@/components/ui/button";
import { InfiniteFeed } from "@/components/blog/infinite-feed";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = await prisma.tag.findUnique({ where: { slug }, select: { name: true } });
  if (!tag) return { title: "Tag not found" };
  return {
    title: `#${tag.name}`,
    description: `Stories tagged #${tag.name} on Inkwell.`,
  };
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const tag = await prisma.tag.findUnique({
    where: { slug },
    select: { name: true, slug: true },
  });
  if (!tag) notFound();

  const res = await getInfinitePosts({
    limit: 6,
    tagSlug: tag.slug,
    publishedOnly: true,
  });
  const initialItems = res.success ? res.data.items : [];
  const initialCursor = res.success ? res.data.nextCursor : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Button
        render={<Link href="/blog" />}
        variant="ghost"
        size="sm"
        className="-ml-2 mb-6"
      >
        <ArrowLeft className="size-4" />
        All stories
      </Button>

      <header className="mb-10 space-y-2">
        <p className="text-sm font-medium text-muted-foreground">Tag</p>
        <h1 className="text-3xl font-bold tracking-tight">#{tag.name}</h1>
      </header>

      <InfiniteFeed
        // Reset the feed when navigating between tags.
        key={tag.slug}
        initialItems={initialItems}
        initialCursor={initialCursor}
        filter={{ tagSlug: tag.slug }}
        emptyMessage={`No published stories are tagged #${tag.name} yet.`}
      />
    </div>
  );
}
