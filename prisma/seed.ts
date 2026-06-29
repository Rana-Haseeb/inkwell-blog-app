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

// ===========================================================================
// Helpers
// ===========================================================================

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

/** A Date `n` days before now. */
function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

/** Convert text into a URL-safe slug. */
function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "post"
  );
}

/** Build a `connectOrCreate` tag payload from display names. */
function tagConnect(names: string[]) {
  return {
    connectOrCreate: names.map((name) => ({
      where: { slug: slugify(name) },
      create: { name, slug: slugify(name) },
    })),
  };
}

// ===========================================================================
// Seed data
// ===========================================================================

type UserKey =
  | "alice" | "bob" | "carol" | "david" | "emma"
  | "farah" | "george" | "hana" | "ivan" | "julia";

interface UserSpec {
  key: UserKey;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  bio: string;
}

const USERS: UserSpec[] = [
  { key: "alice", name: "Alice Johnson", email: "alice@inkwell.dev", role: "ADMIN", bio: "Platform lead. Writing about the modern web and how it's built." },
  { key: "bob", name: "Bob Martinez", email: "bob@inkwell.dev", role: "USER", bio: "Backend engineer obsessed with data modeling and clean queries." },
  { key: "carol", name: "Carol Nguyen", email: "carol@inkwell.dev", role: "USER", bio: "Product designer turning rough ideas into calm interfaces." },
  { key: "david", name: "David Okafor", email: "david@inkwell.dev", role: "USER", bio: "DevOps engineer. I make deploys boring on purpose." },
  { key: "emma", name: "Emma Larsson", email: "emma@inkwell.dev", role: "USER", bio: "Writing about focus, craft, and the developer life." },
  { key: "farah", name: "Farah Haddad", email: "farah@inkwell.dev", role: "USER", bio: "ML engineer exploring applied AI without the hype." },
  { key: "george", name: "George Mwangi", email: "george@inkwell.dev", role: "USER", bio: "Mobile dev building cross-platform apps that feel native." },
  { key: "hana", name: "Hana Suzuki", email: "hana@inkwell.dev", role: "USER", bio: "QA lead. I break things so your users never have to." },
  { key: "ivan", name: "Ivan Petrov", email: "ivan@inkwell.dev", role: "USER", bio: "Performance nerd chasing milliseconds across the stack." },
  { key: "julia", name: "Julia Santos", email: "julia@inkwell.dev", role: "USER", bio: "Frontend engineer championing accessible-by-default UIs." },
];

// Verified Unsplash cover images. Every post gets one (cycling through), so the
// feed never falls back to the empty-cover placeholder.
const COVERS = [
  "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80",
  "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80",
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80",
  "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=1200&q=80",
  "https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=1200&q=80",
  "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&q=80",
  "https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=1200&q=80",
  "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1200&q=80",
  "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&q=80",
  "https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=1200&q=80",
  "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=1200&q=80",
  "https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?w=1200&q=80",
  "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&q=80",
];

interface PostSpec {
  title: string;
  summary: string;
  tags: string[];
  paras: string[];
  cover?: number; // index into COVERS
  published?: boolean; // default true
  ageDays: number; // createdAt = now - ageDays
  views: number; // total view events
}

// Three posts per author. Topics match each persona for a believable feed.
const POSTS: Record<UserKey, PostSpec[]> = {
  alice: [
    { title: "The App Router, One Year In", summary: "Hard-won lessons from shipping React Server Components in production.", tags: ["Next.js", "React", "Architecture"], cover: 0, ageDays: 6, views: 240,
      paras: ["A year of running the App Router in production has reshaped how our team thinks about the boundary between server and client.", "The biggest win wasn't performance — it was deleting the API layer we used to maintain by hand."] },
    { title: "Server Actions Without the Footguns", summary: "Patterns for safe, fully typed mutations from the client.", tags: ["Next.js", "TypeScript"], ageDays: 20, views: 180,
      paras: ["Server Actions feel like magic until the first time you forget to validate input at the boundary.", "Treat every action like a public endpoint: validate, authorize, then mutate — in that order, every time."] },
    { title: "Caching in Next.js, Demystified", summary: "A mental model for the four cache layers you actually touch.", tags: ["Next.js", "Performance"], cover: 3, ageDays: 41, views: 130,
      paras: ["Most caching confusion disappears once you can name the four layers and who invalidates each one.", "When in doubt, make it dynamic first and add caching deliberately, not the other way around."] },
  ],
  bob: [
    { title: "Designing Schemas That Scale", summary: "Normalization, indexes, and knowing when to break the rules.", tags: ["Database", "Prisma"], cover: 1, ageDays: 9, views: 165,
      paras: ["A schema is a promise about how your data will behave under pressure.", "Denormalize for reads you can measure, not for reads you imagine you'll need someday."] },
    { title: "Prisma 7 Driver Adapters in Practice", summary: "Going edge-friendly without surrendering type safety.", tags: ["Prisma", "TypeScript", "Database"], ageDays: 27, views: 120,
      paras: ["Driver adapters quietly removed the heaviest part of the old Prisma runtime.", "The migration was almost boring — which, for a database layer, is the highest praise I can give."] },
    { title: "The N+1 Problem, Solved Three Ways", summary: "Batching, joins, and dataloaders compared head to head.", tags: ["Database", "Performance"], cover: 4, ageDays: 52, views: 95,
      paras: ["The N+1 query is the most common performance bug I find in code reviews.", "Each fix has a sweet spot; the skill is recognizing which shape of problem you actually have."] },
  ],
  carol: [
    { title: "Designing for Dark Mode", summary: "Color, contrast, and the traps hiding in between.", tags: ["Design", "CSS", "UX"], cover: 2, ageDays: 4, views: 210,
      paras: ["Dark mode is not light mode with the colors flipped — it's a different lighting environment.", "Pure black backgrounds feel harsh; a soft near-black with layered elevation reads far better."] },
    { title: "Microcopy That Earns Trust", summary: "Small words doing heavy lifting on every screen.", tags: ["UX", "Writing"], ageDays: 18, views: 140,
      paras: ["The empty state, the error, the confirm button — that's where your product's voice actually lives.", "Good microcopy answers the question the user is silently asking right at that moment."] },
    { title: "A Practical Guide to Design Tokens", summary: "One source of truth for color, space, and type.", tags: ["Design", "CSS"], cover: 5, published: false, ageDays: 36, views: 70,
      paras: ["Design tokens turn 'the brand blue' from a hex code people copy into a decision you make once.", "Start with three scales — color, spacing, and radius — before you try to tokenize everything."] },
  ],
  david: [
    { title: "Docker for Local Development", summary: "A clean, fast container setup your team will actually keep.", tags: ["Docker", "DevOps"], cover: 3, ageDays: 7, views: 175,
      paras: ["The goal of local Docker isn't parity with production — it's a one-command onboarding for new teammates.", "Cache your dependency layer aggressively and your rebuilds drop from minutes to seconds."] },
    { title: "Zero-Downtime Deploys on a Budget", summary: "Blue-green without the enterprise price tag.", tags: ["DevOps", "Cloud"], ageDays: 23, views: 130,
      paras: ["You don't need a service mesh to deploy without dropping requests.", "A health check, two slots, and a careful drain step get you most of the way there."] },
    { title: "Observability for Small Teams", summary: "Logs, metrics, traces — start simple, grow later.", tags: ["DevOps", "Monitoring"], cover: 4, ageDays: 49, views: 90,
      paras: ["Observability is less about tools and more about asking 'how would I know if this broke?'", "Structured logs alone will answer eighty percent of your three-AM questions."] },
  ],
  emma: [
    { title: "Deep Work for Developers", summary: "Protecting focus in a Slack-shaped world.", tags: ["Productivity", "Career"], cover: 5, ageDays: 5, views: 260,
      paras: ["Context switching is the silent tax on every engineering team.", "Two protected hours of uninterrupted focus will out-ship a fragmented eight-hour day."] },
    { title: "Write to Think", summary: "Why every engineer should keep a blog.", tags: ["Writing", "Career"], ageDays: 16, views: 150,
      paras: ["Writing forces the fuzzy thought to become a sentence, and the sentence reveals the gap.", "You don't blog because you're an expert; you become one partly by blogging."] },
    { title: "Saying No, Kindly", summary: "Boundaries that keep you shipping the right things.", tags: ["Career", "Productivity"], ageDays: 33, views: 100,
      paras: ["Every yes is a quiet no to something else on your plate.", "A kind, specific no protects both your roadmap and the relationship."] },
  ],
  farah: [
    { title: "RAG in Plain English", summary: "Retrieval-augmented generation, minus the hype.", tags: ["AI", "Machine Learning"], cover: 0, ageDays: 3, views: 300,
      paras: ["RAG is just giving a language model an open-book exam instead of a closed-book one.", "Most RAG quality problems are retrieval problems wearing a generation costume."] },
    { title: "Evaluating LLM Outputs", summary: "Metrics that actually correlate with quality.", tags: ["AI", "Machine Learning"], ageDays: 14, views: 190,
      paras: ["If you can't measure your model's output, you can't safely change your prompt.", "Build a small, honest eval set early; it pays for itself within a week."] },
    { title: "Prompt Engineering Is Just Engineering", summary: "Versioning, tests, and guardrails for prompts.", tags: ["AI"], cover: 1, ageDays: 30, views: 140,
      paras: ["A prompt in production is code, and code without version control is a liability.", "Treat prompts like any other input: validate around them and test their behavior."] },
  ],
  george: [
    { title: "React Native vs. the Web", summary: "Choosing the right tool for your mobile bet.", tags: ["Mobile", "React"], cover: 2, ageDays: 8, views: 125,
      paras: ["The right answer depends less on the framework and more on who maintains it next year.", "Reach for native modules only when the user can actually feel the difference."] },
    { title: "Offline-First, Done Right", summary: "Sync strategies for flaky, real-world networks.", tags: ["Mobile"], published: false, ageDays: 25, views: 65,
      paras: ["Offline-first starts with a hard truth: the network is a feature, not a guarantee.", "A clear conflict-resolution policy beats a clever one your team can't reason about."] },
    { title: "Push Notifications Without Tears", summary: "A survival guide to mobile push.", tags: ["Mobile"], ageDays: 44, views: 78,
      paras: ["Push is the only channel where a bug interrupts someone's dinner.", "Earn the permission, respect the quiet hours, and always give a reason to tap."] },
  ],
  hana: [
    { title: "Testing What Matters", summary: "Coverage is a number; behavior is the truth.", tags: ["Testing", "Quality"], cover: 3, ageDays: 10, views: 150,
      paras: ["A hundred percent coverage of the wrong things is still zero percent confidence.", "Test the behavior a user depends on, then sleep better on release day."] },
    { title: "Flaky Tests Are a Design Smell", summary: "Stabilize by fixing the system, not the test.", tags: ["Testing"], ageDays: 29, views: 95,
      paras: ["A flaky test is usually telling you the truth about a race you haven't fixed.", "Quarantine it, but never delete the signal it's trying to send."] },
    { title: "Contract Testing 101", summary: "Confidence at the boundaries between services.", tags: ["Testing"], cover: 4, published: false, ageDays: 55, views: 50,
      paras: ["Integration tests are slow and brittle; contract tests give most of the safety for a fraction of the cost.", "Let the consumer define the contract — they're the ones who'll break."] },
  ],
  ivan: [
    { title: "Chasing the First Contentful Paint", summary: "A performance budget that actually sticks.", tags: ["Performance", "Frontend"], cover: 5, ageDays: 6, views: 200,
      paras: ["Performance is a feature, and like any feature it needs an owner and a budget.", "Ship the budget as a CI check so regressions fail the build, not the user."] },
    { title: "The Cost of Abstraction", summary: "When DRY quietly makes everything slow.", tags: ["Performance"], ageDays: 22, views: 130,
      paras: ["Every abstraction is a small loan you take out against future clarity and speed.", "Measure before you generalize; the hot path rarely wants to be clever."] },
    { title: "Profiling Node Like a Pro", summary: "Flame graphs, demystified.", tags: ["Performance", "Node.js"], cover: 0, ageDays: 47, views: 85,
      paras: ["A flame graph turns a vague 'it's slow' into a precise 'this function is the problem'.", "Profile in conditions close to production, or you'll optimize a bottleneck that doesn't exist."] },
  ],
  julia: [
    { title: "Accessibility Is Not Optional", summary: "Building for everyone, by default.", tags: ["Accessibility", "Frontend"], cover: 1, ageDays: 5, views: 220,
      paras: ["Accessibility isn't a checklist you bolt on at the end; it's a quality of the thing you build.", "Semantic HTML gets you most of the way for free — start there before reaching for ARIA."] },
    { title: "Keyboard-First Interfaces", summary: "Focus management that just works.", tags: ["Accessibility", "UX"], ageDays: 19, views: 150,
      paras: ["If you can't use it with a keyboard, a meaningful number of people can't use it at all.", "Visible focus is not ugly — it's the map that keyboard users navigate by."] },
    { title: "ARIA: Use Sparingly", summary: "The first rule of ARIA is don't use ARIA.", tags: ["Accessibility"], cover: 2, ageDays: 38, views: 105,
      paras: ["The first rule of ARIA is to not use ARIA when a native element will do.", "A wrong ARIA role is worse than none; it actively lies to assistive technology."] },
  ],
};

// follower -> the authors they follow (asymmetric, varied degrees).
const FOLLOWS: Record<UserKey, UserKey[]> = {
  alice: ["bob", "carol", "farah", "ivan"],
  bob: ["alice", "david", "hana"],
  carol: ["alice", "julia", "emma"],
  david: ["bob", "ivan", "george"],
  emma: ["alice", "carol", "farah", "julia"],
  farah: ["alice", "emma", "ivan"],
  george: ["david", "hana"],
  hana: ["bob", "ivan", "julia"],
  ivan: ["alice", "farah", "david"],
  julia: ["carol", "emma", "hana"],
};

// user -> post keys (`${authorKey}:${index}`) they bookmark (always others' posts).
const BOOKMARKS: Record<UserKey, string[]> = {
  alice: ["farah:0", "ivan:0", "carol:0"],
  bob: ["alice:0", "david:0", "hana:1"],
  carol: ["julia:0", "emma:0", "alice:2"],
  david: ["bob:1", "ivan:2", "george:0"],
  emma: ["farah:1", "alice:0", "julia:1"],
  farah: ["alice:0", "ivan:1", "emma:0"],
  george: ["david:0", "hana:0"],
  hana: ["bob:0", "ivan:0", "julia:2"],
  ivan: ["alice:1", "farah:0", "david:1"],
  julia: ["carol:0", "emma:2", "hana:0"],
};

// A few comment threads (parentRef indexes into the same array by `at`).
interface CommentSpec {
  at: string; // unique id within this array, for reply parents
  postKey: string;
  byKey: UserKey;
  content: string;
  parent?: string; // `at` of the parent comment
  ageDays: number;
}

const COMMENTS: CommentSpec[] = [
  { at: "c1", postKey: "farah:0", byKey: "bob", content: "Clearest explanation of RAG I've read — the open-book analogy finally made it click.", ageDays: 2 },
  { at: "c2", postKey: "farah:0", byKey: "alice", content: "Agreed. The 'retrieval problem in a generation costume' line is going on our team wiki.", parent: "c1", ageDays: 1 },
  { at: "c3", postKey: "alice:0", byKey: "emma", content: "The caching section saved me an afternoon of guesswork. Thank you!", ageDays: 4 },
  { at: "c4", postKey: "carol:0", byKey: "julia", content: "The note about near-black over pure black is so underrated.", ageDays: 3 },
  { at: "c5", postKey: "carol:0", byKey: "carol", content: "Thanks Julia! Elevation layering is the trick most people miss.", parent: "c4", ageDays: 2 },
  { at: "c6", postKey: "ivan:0", byKey: "david", content: "We added the budget as a CI check after reading this. Game changer.", ageDays: 5 },
  { at: "c7", postKey: "emma:0", byKey: "hana", content: "Needed this today. The two-hours-of-focus point hit home.", ageDays: 3 },
  { at: "c8", postKey: "david:0", byKey: "george", content: "Copy-paste ready and it actually worked first try. Rare!", ageDays: 6 },
];

// ===========================================================================
// Seeding
// ===========================================================================

async function main() {
  console.log("🌱  Seeding database (full rebuild)...");

  // ---------------------------------------------------------------------
  // Wipe everything, in FK-dependency order. This is a destructive reseed:
  // it intentionally removes all existing users and their content so the demo
  // dataset below is the single source of truth.
  // ---------------------------------------------------------------------
  await prisma.notification.deleteMany();
  await prisma.postView.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.post.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.user.deleteMany();
  console.log("🧹  Cleared previous data");

  // ---------------------------------------------------------------------
  // Users (shared demo password so any account is loginable).
  // ---------------------------------------------------------------------
  const passwordHash = await hash("password123", 10);
  const userId: Record<UserKey, string> = {} as Record<UserKey, string>;

  for (const u of USERS) {
    const created = await prisma.user.create({
      data: {
        email: u.email,
        name: u.name,
        bio: u.bio,
        image: `https://i.pravatar.cc/150?u=${u.email}`,
        passwordHash,
        role: u.role,
      },
      select: { id: true },
    });
    userId[u.key] = created.id;
  }
  console.log(`👤  Created ${USERS.length} users (1 admin: alice@inkwell.dev)`);

  // ---------------------------------------------------------------------
  // Posts (3 per author) + view events. Post keys: `${authorKey}:${index}`.
  // ---------------------------------------------------------------------
  const postId: Record<string, string> = {};
  const postMeta: Record<string, { ageDays: number; published: boolean }> = {};
  const viewRows: { postId: string; createdAt: Date }[] = [];
  let postCount = 0;
  let coverCursor = 0; // cycles through COVERS so every post has an image

  for (const u of USERS) {
    const specs = POSTS[u.key];
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const published = s.published ?? true;
      const createdAt = daysAgo(s.ageDays);

      const post = await prisma.post.create({
        data: {
          title: s.title,
          slug: slugify(s.title),
          summary: s.summary,
          content: richText(...s.paras),
          coverImage: COVERS[(s.cover ?? coverCursor++) % COVERS.length],
          published,
          viewCount: s.views,
          readTime: estimateReadTime(...s.paras),
          authorId: userId[u.key],
          createdAt,
          tags: tagConnect(s.tags),
        },
        select: { id: true },
      });

      const key = `${u.key}:${i}`;
      postId[key] = post.id;
      postMeta[key] = { ageDays: s.ageDays, published };
      postCount++;

      // Spread `views` view events between the post's creation and now.
      const start = createdAt.getTime();
      const end = Date.now();
      for (let v = 0; v < s.views; v++) {
        viewRows.push({ postId: post.id, createdAt: new Date(start + Math.random() * (end - start)) });
      }
    }
  }

  // Bulk-insert view events in chunks to keep statements reasonable.
  for (let i = 0; i < viewRows.length; i += 1000) {
    await prisma.postView.createMany({ data: viewRows.slice(i, i + 1000) });
  }
  console.log(`📝  Created ${postCount} posts and 📈 ${viewRows.length} view events`);

  // ---------------------------------------------------------------------
  // Follows.
  // ---------------------------------------------------------------------
  const followData: { followerId: string; followingId: string }[] = [];
  for (const [follower, targets] of Object.entries(FOLLOWS) as [UserKey, UserKey[]][]) {
    for (const target of targets) {
      if (target === follower) continue;
      followData.push({ followerId: userId[follower], followingId: userId[target] });
    }
  }
  await prisma.follow.createMany({ data: followData, skipDuplicates: true });
  console.log(`➕  Created ${followData.length} follow relationships`);

  // ---------------------------------------------------------------------
  // Bookmarks.
  // ---------------------------------------------------------------------
  const bookmarkData: { userId: string; postId: string }[] = [];
  for (const [user, postKeys] of Object.entries(BOOKMARKS) as [UserKey, string[]][]) {
    for (const pk of postKeys) {
      if (postId[pk]) bookmarkData.push({ userId: userId[user], postId: postId[pk] });
    }
  }
  await prisma.bookmark.createMany({ data: bookmarkData, skipDuplicates: true });
  console.log(`🔖  Created ${bookmarkData.length} bookmarks`);

  // ---------------------------------------------------------------------
  // Likes — each user likes posts 0 & 1 of the next three authors (wrap-around),
  // skipping drafts and self-likes. `createdAt` lands within the post's life so
  // the analytics "likes" line is a visible curve.
  // ---------------------------------------------------------------------
  const likeData: { userId: string; postId: string; createdAt: Date }[] = [];
  for (let i = 0; i < USERS.length; i++) {
    for (const offset of [1, 2, 3]) {
      const author = USERS[(i + offset) % USERS.length].key;
      for (const idx of [0, 1]) {
        const key = `${author}:${idx}`;
        const meta = postMeta[key];
        if (!postId[key] || !meta || !meta.published) continue;
        const within = Math.max(1, Math.min(28, meta.ageDays));
        likeData.push({
          userId: userId[USERS[i].key],
          postId: postId[key],
          createdAt: daysAgo(1 + Math.floor(Math.random() * within)),
        });
      }
    }
  }
  await prisma.like.createMany({ data: likeData, skipDuplicates: true });
  console.log(`❤️   Created ${likeData.length} likes`);

  // ---------------------------------------------------------------------
  // Comments (with a couple of threaded replies). Timestamps are backdated via
  // raw SQL so the @updatedAt column matches createdAt and they aren't flagged
  // as "edited".
  // ---------------------------------------------------------------------
  const commentId: Record<string, string> = {};
  let commentCount = 0;
  for (const c of COMMENTS) {
    if (!postId[c.postKey]) continue;
    const created = await prisma.comment.create({
      data: {
        content: c.content,
        postId: postId[c.postKey],
        userId: userId[c.byKey],
        parentId: c.parent ? commentId[c.parent] ?? null : null,
      },
      select: { id: true },
    });
    commentId[c.at] = created.id;
    const ts = daysAgo(c.ageDays);
    await prisma.$executeRaw`UPDATE "Comment" SET "createdAt" = ${ts}, "updatedAt" = ${ts} WHERE id = ${created.id}`;
    commentCount++;
  }
  console.log(`💬  Created ${commentCount} comments`);

  console.log("✅  Seeding complete.");
  console.log("🔑  Log in with any user — password: password123  (admin: alice@inkwell.dev)");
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
