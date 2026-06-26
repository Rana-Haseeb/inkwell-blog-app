import "dotenv/config";

import { hash } from "bcryptjs";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Add it to your .env file.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

/** Minimal TipTap-style document, serialized to a JSON string for `Post.content`. */
function richText(...paragraphs: string[]): string {
  return JSON.stringify({
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  });
}

/** Rough reading-time estimate at ~200 words per minute. */
function estimateReadTime(...paragraphs: string[]): number {
  const words = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Build a `connectOrCreate` tag payload from display names. */
function tags(...names: string[]) {
  return {
    connectOrCreate: names.map((name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      return { where: { slug }, create: { name, slug } };
    }),
  };
}

async function main() {
  console.log("🌱  Seeding database...");

  // ---------------------------------------------------------------------
  // Idempotent seed. Nothing is deleted — everything is upserted by a stable
  // natural key (user→email, post→slug) so re-running this script keeps
  // existing rows (and their IDs) intact. That matters because user IDs are
  // baked into active session JWTs: wiping and recreating users would log
  // everyone out and orphan their authored posts on every reseed.
  // ---------------------------------------------------------------------

  // ---------------------------------------------------------------------
  // Users — upsert by email (unique). Real OAuth users are left untouched.
  // ---------------------------------------------------------------------
  const passwordHash = await hash("password123", 10);

  const alice = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: {
      name: "Alice Johnson",
      image: "https://i.pravatar.cc/150?u=alice@example.com",
      passwordHash,
      role: "ADMIN",
    },
    create: {
      email: "alice@example.com",
      name: "Alice Johnson",
      image: "https://i.pravatar.cc/150?u=alice@example.com",
      passwordHash,
      role: "ADMIN",
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@example.com" },
    update: {
      name: "Bob Martinez",
      image: "https://i.pravatar.cc/150?u=bob@example.com",
      passwordHash,
      role: "USER",
    },
    create: {
      email: "bob@example.com",
      name: "Bob Martinez",
      image: "https://i.pravatar.cc/150?u=bob@example.com",
      passwordHash,
      role: "USER",
    },
  });

  // OAuth-style account: no password hash.
  const carol = await prisma.user.upsert({
    where: { email: "carol@example.com" },
    update: {
      name: "Carol Nguyen",
      image: "https://i.pravatar.cc/150?u=carol@example.com",
    },
    create: {
      email: "carol@example.com",
      name: "Carol Nguyen",
      image: "https://i.pravatar.cc/150?u=carol@example.com",
      role: "USER",
    },
  });

  console.log(`👤  Upserted users: ${alice.name}, ${bob.name}, ${carol.name}`);

  // ---------------------------------------------------------------------
  // Posts
  // ---------------------------------------------------------------------
  const post1Paras = [
    "Next.js 15 brings the App Router to full maturity, with server components and server actions as first-class citizens.",
    "In this post we explore how to structure a production-ready application, from data fetching patterns to caching strategies.",
  ];

  const helloPost = await prisma.post.upsert({
    where: { slug: "getting-started-with-nextjs-15" },
    update: {
      title: "Getting Started with Next.js 15",
      summary:
        "A practical tour of the App Router, server components, and server actions.",
      content: richText(...post1Paras),
      coverImage:
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80",
      published: true,
      readTime: estimateReadTime(...post1Paras),
      authorId: alice.id,
      tags: tags("Next.js", "React", "Web Dev"),
    },
    create: {
      title: "Getting Started with Next.js 15",
      slug: "getting-started-with-nextjs-15",
      summary:
        "A practical tour of the App Router, server components, and server actions.",
      content: richText(...post1Paras),
      coverImage:
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80",
      published: true,
      viewCount: 128,
      readTime: estimateReadTime(...post1Paras),
      authorId: alice.id,
      tags: tags("Next.js", "React", "Web Dev"),
    },
  });

  const post2Paras = [
    "Prisma 7 replaces the Rust query engine with driver adapters, giving you a lighter, edge-friendly client.",
    "We'll model a blog domain with users, posts, threaded comments, likes, and bookmarks — complete with relational constraints.",
  ];

  const prismaPost = await prisma.post.upsert({
    where: { slug: "type-safe-databases-with-prisma-7" },
    update: {
      title: "Type-Safe Databases with Prisma 7",
      summary:
        "Driver adapters, compound unique constraints, and self-relations in practice.",
      content: richText(...post2Paras),
      coverImage:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
      published: true,
      readTime: estimateReadTime(...post2Paras),
      authorId: bob.id,
      tags: tags("Prisma", "Database", "TypeScript"),
    },
    create: {
      title: "Type-Safe Databases with Prisma 7",
      slug: "type-safe-databases-with-prisma-7",
      summary:
        "Driver adapters, compound unique constraints, and self-relations in practice.",
      content: richText(...post2Paras),
      coverImage:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
      published: true,
      viewCount: 76,
      readTime: estimateReadTime(...post2Paras),
      authorId: bob.id,
      tags: tags("Prisma", "Database", "TypeScript"),
    },
  });

  // A draft post to exercise the `published = false` path.
  const draftParas = [
    "This is an unpublished draft. It should not appear in public listings.",
  ];

  await prisma.post.upsert({
    where: { slug: "draft-upcoming-features" },
    update: {
      title: "Draft: Upcoming Features",
      summary: "A work in progress.",
      content: richText(...draftParas),
      published: false,
      readTime: estimateReadTime(...draftParas),
      authorId: alice.id,
    },
    create: {
      title: "Draft: Upcoming Features",
      slug: "draft-upcoming-features",
      summary: "A work in progress.",
      content: richText(...draftParas),
      published: false,
      readTime: estimateReadTime(...draftParas),
      authorId: alice.id,
    },
  });

  console.log(`📝  Upserted posts: "${helloPost.title}", "${prismaPost.title}", and 1 draft`);

  // ---------------------------------------------------------------------
  // Comments (with nested / threaded replies). Comments have no natural
  // unique key, so we only seed the demo thread when a post has none yet —
  // this keeps reseeds idempotent and never touches user-written comments.
  // ---------------------------------------------------------------------
  const helloHasComments =
    (await prisma.comment.count({ where: { postId: helloPost.id } })) > 0;

  if (!helloHasComments) {
    const bobTopComment = await prisma.comment.create({
      data: {
        content: "Great write-up! The server actions section really clicked for me.",
        postId: helloPost.id,
        userId: bob.id,
      },
    });

    // Alice replies to Bob (depth 1).
    const aliceReply = await prisma.comment.create({
      data: {
        content: "Thanks Bob! Glad it helped. Anything you'd like me to expand on?",
        postId: helloPost.id,
        userId: alice.id,
        parentId: bobTopComment.id,
      },
    });

    // Carol replies to Alice's reply (depth 2 — true nesting).
    await prisma.comment.create({
      data: {
        content: "A follow-up on caching strategies would be amazing 🙌",
        postId: helloPost.id,
        userId: carol.id,
        parentId: aliceReply.id,
      },
    });
  }

  const prismaHasComments =
    (await prisma.comment.count({ where: { postId: prismaPost.id } })) > 0;

  if (!prismaHasComments) {
    // An independent top-level comment on the second post.
    await prisma.comment.create({
      data: {
        content: "Driver adapters are a game changer for edge deployments.",
        postId: prismaPost.id,
        userId: carol.id,
      },
    });
  }

  console.log("💬  Ensured nested comment thread (3 levels deep) + standalone comment");

  // ---------------------------------------------------------------------
  // Likes & bookmarks (compound-unique on userId + postId). `skipDuplicates`
  // makes re-running a no-op for rows that already exist.
  // ---------------------------------------------------------------------
  await prisma.like.createMany({
    data: [
      { userId: bob.id, postId: helloPost.id },
      { userId: carol.id, postId: helloPost.id },
      { userId: alice.id, postId: prismaPost.id },
    ],
    skipDuplicates: true,
  });

  await prisma.bookmark.createMany({
    data: [
      { userId: bob.id, postId: prismaPost.id },
      { userId: carol.id, postId: helloPost.id },
    ],
    skipDuplicates: true,
  });

  console.log("❤️   Ensured likes and 🔖 bookmarks");

  // ---------------------------------------------------------------------
  // Follows (compound-unique on follower + following). Bob & Carol follow
  // Alice; Alice follows Bob — enough to demo the "Following" feed.
  // ---------------------------------------------------------------------
  await prisma.follow.createMany({
    data: [
      { followerId: bob.id, followingId: alice.id },
      { followerId: carol.id, followingId: alice.id },
      { followerId: alice.id, followingId: bob.id },
    ],
    skipDuplicates: true,
  });

  console.log("➕  Ensured follow relationships");
  console.log("✅  Seeding complete.");
}

main()
  .catch((error) => {
    console.error("❌  Seeding failed:");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
