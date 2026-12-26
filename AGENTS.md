# AGENTS.md

This document defines the product vision, tech stack, folder structure, and engineering principles for AI agents and developers working on this repository.

## 1. Project Overview & Core Goal

- **Project**: TodoSpace (`todospace`) — To-Do List Web Application
- **Problem Statement**: Existing to-do list apps often require *complex, difficult initial setup in order to manage tasks systematically*.
- **Core Goal**: **"Enable systematic and detailed task management through an easy, intuitive user experience."**
  - Anyone should be able to capture and organize tasks immediately without complicated upfront configuration.
  - Follow **Progressive Disclosure**: start with effortless, minimal task entry, and let users naturally structure and refine tasks (subtasks, schedules, priorities, context, etc.) only when needed.
- **Platform Roadmap**:
  1. **Phase 1 (Current)**: Next.js **desktop web** application first (wide-screen layout, fast capture/organization, keyboard-friendly UX).
  2. **Phase 2 (Planned)**: **Mobile** version (keep domain logic and data layers cleanly decoupled from UI components for reuse).

## 2. Tech Stack

- **Framework**: Next.js 16 (App Router, `src/` directory, Turbopack)
- **UI**: React 19, TypeScript, Tailwind CSS v4, shadcn/ui, ReUI
- **Backend / Auth / Database**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Linting**: ESLint (`eslint-config-next`)
- **Package Manager**: `npm` (keep `package-lock.json` committed)

## 3. Standard Folder Structure

Maintain the standard Next.js App Router directory layout. Avoid adding unnecessary top-level directories and place files according to the structure below:

```text
todospace/
├── AGENTS.md                 # Project guidelines and agent instructions
├── .env.example              # Environment variable template (tracked in Git)
├── .env.local                # Local environment variables & secrets (gitignored)
├── next.config.ts            # Next.js configuration
├── package.json
├── tsconfig.json
├── public/                   # Static assets (images, icons, etc.)
└── src/
    ├── proxy.ts              # Next.js 16 request proxy (Supabase Auth session refresh)
    ├── app/                  # App Router pages, layouts, and Route Handlers
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── globals.css
    ├── components/           # Reusable UI components
    ├── lib/                  # External clients and shared business logic
    │   └── supabase/
    │       ├── client.ts     # Supabase browser client (Client Components)
    │       ├── server.ts     # Supabase server client (RSC, Server Actions, Route Handlers)
    │       └── proxy.ts      # Session refresh helper
    └── types/                # Domain types and generated Supabase DB types
```

## 4. Architecture & Development Principles

### UX & Product Design
- **Low Barrier to Entry**: Never force complex boards, projects, or custom field setup before a user can start managing tasks.
- **Effortless Structure & Detail**: Keep default views clean and uncluttered, while making task breakdowns, due dates, statuses, and priorities intuitive to add progressively.
- **Desktop-First, Mobile-Ready**: Optimize Phase 1 for desktop screens, while keeping data access and domain models (`src/lib`, `src/types`) independent of UI components so they can be shared with the future mobile version.

### Next.js, React & UI Components
- **Prefer shadcn/ui & ReUI**: Whenever possible, source UI components from **shadcn/ui** and **ReUI** rather than building components from scratch.
- Default to **Server Components**; add `'use client'` only to leaf components that require browser events or client state.
- Consistently use the `@/*` (`src/*`) import alias.
- Keep TypeScript `strict` mode enabled and avoid `any`.

### Supabase & Security
- **Client Separation**:
  - Browser code: use `createClient()` from `@/lib/supabase/client`.
  - Server code (RSC, Server Actions, Route Handlers): use `await createClient()` from `@/lib/supabase/server`.
- **Environment Variables**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - Never prefix `service_role` or secret keys with `NEXT_PUBLIC_` or expose them to the browser.
- **Auth Verification**: Never trust raw session cookies on the server for authorization. Verify users with `supabase.auth.getClaims()` (or `getUser()` when needed).
- **Row Level Security (RLS)**:
  - Enable RLS on every table in the `public` schema.
  - Do not use deprecated `auth.role()`. Specify target roles explicitly with `TO authenticated` combined with ownership predicates such as `(select auth.uid()) = user_id`.
  - Include both `USING` and `WITH CHECK` clauses on `UPDATE` policies.
  - Never use `user_metadata` for authorization decisions, as it is user-editable.

## 5. Development Commands & Verification

### Before Starting Any Task: Check the Servers
Check that all of these are running, and start whatever is not:

| Order | Server | Check | Start |
|---|---|---|---|
| 1 | Docker Desktop | `docker info` | Launch Docker Desktop |
| 2 | Local Supabase (API `:54321`, Studio `:54323`) | `npx supabase status` | `npm run db:start` |
| 3 | Next.js dev server | `http://localhost:3000` responds | `npm run dev` |

Only one dev server can run per folder, so reuse one that is already running.

### Environments
| Environment | Branch | Env variables | Database |
|---|---|---|---|
| Development | `main` | `.env.local` | Local Supabase (Docker) |
| Production (real use) | `publish` | Vercel project settings (Production) | Cloud Supabase project `todospace` |

- Never point `.env.local` at the production database.
- Deploy only when the user asks: `git push origin main:publish`.
- Schema changes go in `supabase/migrations/`. Apply a new migration to the production database before deploying code that depends on it.

### Commands

```bash
npm run dev      # Start local dev server (http://localhost:3000)
npm run lint     # Run ESLint checks
npm run build    # Run production build and TypeScript type check
```

> **Windows PowerShell Note**: If PowerShell execution policy blocks `npm` scripts, use `npm.cmd` or `npx.cmd`.

Always verify that `npm run lint` and `npm run build` pass before finishing a task.

## 6. Git Conventions

- **Remote Repository**: `https://github.com/thdtmddn/todospace.git`
- **Branches**: Commit only on the `main` branch. Do not create feature/fix branches. `publish` is the deployment branch: never commit on it directly (see Environments).
- **Commit Messages**: Follow Conventional Commits:
  - `feat:` New feature
  - `fix:` Bug fix
  - `refactor:` Code restructuring without behavior change
  - `style:` UI/styling or formatting changes
  - `docs:` Documentation updates
  - `chore:` Build, dependencies, or configuration changes
- **Automatic Commit Rule**: After completing all tasks requested in a single user message, automatically commit the changes with a clear, descriptive Conventional Commit message written based on what was done.
- Never commit `.env.local` or any sensitive credentials.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
