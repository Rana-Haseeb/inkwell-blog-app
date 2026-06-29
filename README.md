<div align="center">

# ✒️ Inkwell

### A modern, full-stack blogging platform — write, publish, and discover stories.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Auth.js](https://img.shields.io/badge/Auth.js-v5-purple?logo=auth0&logoColor=white)](https://authjs.dev/)

</div>

---

**Inkwell** is a production-grade blog platform built on the Next.js 15 App Router. It pairs a polished writing experience (a rich-text editor, cover images, tags, drafts) with everything a reader expects — infinite-scroll feeds, search, threaded comments, likes, bookmarks, and author profiles — all wrapped in a fast, fully responsive, dark-mode-ready UI.

> Built end-to-end with React Server Components, Server Actions, and a type-safe data layer — no separate REST/GraphQL API needed.

## ✨ Features

### 🔐 Authentication & Accounts
- **Email + password** sign-up and login with hashed credentials (bcrypt)
- **Google OAuth** one-click sign-in
- **Role-based access** (`USER` / `ADMIN`) with route protection via middleware
- **Full profile management** — edit name, bio, avatar, and change password
- Sessions backed by **JWT** (Auth.js v5 / NextAuth)
- **Rate limiting** on registration, commenting, and liking to curb abuse

### 🛡️ Admin Dashboard
- A protected **`/admin`** area, gated by the `ADMIN` role (middleware + server-side checks)
- **Overview** of platform stats (users, posts, comments, likes)
- **User management** — promote/demote roles and remove accounts
- **Post moderation** — unpublish or delete any post
- **Comment moderation** — remove any comment

### ✍️ Writing & Publishing
- **Rich-text editor** (TipTap) — headings, lists, links, and inline images
- **AI writing assistant** (OpenRouter) — improve a selection, and generate
  titles, a summary, or tags from the draft, right inside the editor
- **Cover image & in-editor uploads** powered by UploadThing
- **Tags** with a chip-style input (auto-created and reused)
- **Draft → Publish** workflow with a live status toggle
- Automatic **slug generation** and **reading-time** estimation
- Author/admin-scoped **edit & delete** authorization

### 📚 Reading & Discovery
- **Infinite-scroll feed** with cursor-based pagination
- **Search** across titles and summaries
- **Tag filter pages** (`/blog/tag/[slug]`) for browsing by topic
- **Related stories** — same-tag / same-author suggestions on every post
- **Table of contents** + **reading-progress bar** generated from post headings
- **Public author profiles** (`/author/[id]`) with bio and published work

### 💬 Engagement & Social
- **Likes** and **bookmarks** with optimistic UI updates
- A personal **Bookmarks** page to save stories for later
- **Threaded comments** with nested replies, plus **inline editing** (with an "edited" marker)
- **Follow authors** and a personalized **"Following" feed**
- **In-app notifications** — a bell dropdown for likes, comments, replies, and follows
- **View counter** per post
- **Share buttons** — X, LinkedIn, and copy-link

### 📊 Analytics & SEO
- **Author analytics dashboard** — views, likes, and comments over the last 30
  days, charted with [Recharts](https://recharts.org/), plus a top-posts table
- **Timestamped view tracking** powering the time-series (denormalized counter
  kept for fast headline numbers)
- **Dynamic `sitemap.xml`** — static pages, published posts, tags, and authors
- **`robots.txt`** that keeps the dashboard, admin, and API out of the index
- **RSS feed** at `/feed.xml`, advertised via `<link rel="alternate">`

### 🎨 Experience
- **Light / Dark / System** theme switching (next-themes)
- Fully **responsive** across mobile, tablet, and desktop
- Accessible UI built on **shadcn/ui** (Base UI primitives)
- **Toast** notifications (Sonner), graceful loading / error / not-found states
- **SEO-ready** — per-page metadata, Open Graph, and Twitter cards

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | [Next.js 15](https://nextjs.org/) (App Router, RSC, Server Actions) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) · [React 19](https://react.dev/) |
| **Database** | [PostgreSQL](https://www.postgresql.org/) via [Prisma 7](https://www.prisma.io/) (driver adapters) |
| **Auth** | [Auth.js v5 / NextAuth](https://authjs.dev/) (Credentials + Google) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) · [shadcn/ui](https://ui.shadcn.com/) (Base UI) |
| **Editor** | [TipTap](https://tiptap.dev/) |
| **AI** | [OpenRouter](https://openrouter.ai/) (free models, e.g. `openai/gpt-oss-120b`) |
| **Charts** | [Recharts](https://recharts.org/) |
| **Uploads** | [UploadThing](https://uploadthing.com/) |
| **Validation** | [Zod v4](https://zod.dev/) |
| **Notifications** | [Sonner](https://sonner.emilkowal.ski/) |

## 🚀 Getting Started

### Prerequisites
- **Node.js 18.18+**
- A **PostgreSQL** database (local, or a hosted provider like [Neon](https://neon.tech) / [Supabase](https://supabase.com))

### 1. Clone & install
```bash
git clone https://github.com/<your-username>/inkwell-blog.git
cd inkwell-blog
npm install
```

### 2. Configure environment
Copy the example file and fill in your own values:
```bash
cp .env.example .env
```
See [`.env.example`](.env.example) for every variable you need:
- `DATABASE_URL` — your PostgreSQL connection string
- `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` — from the [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
- `OPENROUTER_API_KEY` — from [OpenRouter](https://openrouter.ai/keys) (optional; the AI assistant hides itself when unset)
- `UPLOADTHING_TOKEN` — from your [UploadThing dashboard](https://uploadthing.com/dashboard)

### 3. Set up the database
```bash
npm run db:migrate   # apply migrations
npm run db:seed      # seed demo users, posts, and tags
```

### 4. Run the dev server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** 🎉

### 🔑 Demo credentials
After seeding, sign in with:

| Email | Password | Role |
| --- | --- | --- |
| `alice@example.com` | `password123` | Admin |
| `bob@example.com` | `password123` | User |

## 📜 Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production server |
| `npm run lint` | Lint with ESLint |
| `npm run db:migrate` | Create & apply a migration (dev) |
| `npm run db:seed` | Seed the database with demo data (idempotent) |
| `npm run db:studio` | Open Prisma Studio (visual DB browser) |
| `npm run db:reset` | Drop, re-migrate, and re-seed the database |

## 🗂️ Project Structure

```
src/
├── actions/            # Server Actions (posts, comments, engagement, profile)
├── app/
│   ├── (auth)/         # Login & register (route group)
│   ├── api/            # Auth.js & UploadThing route handlers
│   ├── author/[id]/    # Public author profiles
│   ├── blog/           # Feed, post detail, search, tag pages
│   └── dashboard/      # Create/edit posts, bookmarks, profile (protected)
├── components/         # UI, editor, blog, dashboard & auth components
├── lib/                # Prisma client, auth helpers, validations, utils
├── types/              # Shared TypeScript types
├── auth.ts             # Auth.js configuration
└── middleware.ts       # Route protection
prisma/
├── schema.prisma       # Data model
├── migrations/         # Versioned schema migrations
└── seed.ts             # Idempotent database seeder
```

## ☁️ Deployment

Inkwell deploys cleanly to [**Vercel**](https://vercel.com/new):

1. Push the repo to GitHub and import it into Vercel.
2. Add all variables from `.env.example` in the project's **Environment Variables**.
3. Set the build command to `npm run build` (Prisma generates on `postinstall`).
4. Run `npm run db:deploy` against your production database to apply migrations.

> Any Node-compatible host (Railway, Render, Fly.io) works too — just provision a PostgreSQL instance and set the same environment variables.

## 🧭 Roadmap

Ideas on deck for future iterations:
- 📧 Password reset & email verification (via Resend)
- 🌐 Multi-instance rate limiting & AI quotas via Upstash Redis
- 💬 Real-time notifications (websockets / SSE)

## 📄 License

Released under the **MIT License** — free to use, learn from, and build upon.

---

<div align="center">
Built with ❤️ using Next.js, Prisma, and TypeScript.
</div>
