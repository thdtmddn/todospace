# AGENTS.md

This document defines the engineering principles for AI agents and developers working on this repository. Product goals, the platform roadmap and the tech stack are in [README.md](./README.md); read them before making product or UX decisions.

## 1. Package Manager

Use `npm` and keep `package-lock.json` committed.

## 2. Folder Structure

Follow the standard Next.js App Router layout under `src/`. Avoid adding unnecessary top-level directories.

## 3. Architecture & Development Principles

### UX & Product Design
- **Low Barrier to Entry**: Never force complex boards, projects, or custom field setup before a user can start managing tasks.
- **Effortless Structure & Detail**: Keep default views clean and uncluttered, while making task breakdowns, due dates, statuses, and priorities intuitive to add progressively.
- **Desktop and Mobile**: Phones get their own UI (see [docs/mobile-ui.md](./docs/mobile-ui.md)), so a new feature needs a desktop and a mobile screen. Keep data access, domain models and state logic (`src/lib`, `src/types`, `src/hooks`) independent of UI components so both share them.

### Next.js, React & UI Components
- **Prefer shadcn/ui & ReUI**: Whenever possible, source UI components from **shadcn/ui** and **ReUI** rather than building components from scratch.
- Default to **Server Components**; add `'use client'` only to leaf components that require browser events or client state.
- Consistently use the `@/*` (`src/*`) import alias.
- Keep TypeScript `strict` mode enabled and avoid `any`.

### Supabase & Security
- **Client Separation**:
  - Browser code: use `createClient()` from `@/lib/supabase/client`.
  - Server code (RSC, Server Actions, Route Handlers): use `await createClient()` from `@/lib/supabase/server`.
- **Environment Variables**: Never prefix `service_role` or secret keys with `NEXT_PUBLIC_` or expose them to the browser.
- **Auth Verification**: Never trust raw session cookies on the server for authorization. Verify users with `supabase.auth.getClaims()` (or `getUser()` when needed).
- **Row Level Security (RLS)**:
  - Enable RLS on every table in the `public` schema.
  - Do not use deprecated `auth.role()`. Specify target roles explicitly with `TO authenticated` combined with ownership predicates such as `(select auth.uid()) = user_id`.
  - Include both `USING` and `WITH CHECK` clauses on `UPDATE` policies.
  - Never use `user_metadata` for authorization decisions, as it is user-editable.

## 4. Development Commands & Verification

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

Run `npm run lint` and `npm run build` only when the task changes code (including config files), and make sure both pass before finishing. Do not run them for document-only changes.

## 5. Git Conventions

- **Branches**: Build each new feature on its own `feat/<name>` branch off `main`; commit fixes and small changes directly on `main`. Merge a feature branch into `main` only when the user asks. `publish` is the deployment branch: never commit on it directly (see Environments).
- **Commit Messages**: Follow Conventional Commits.
- **Automatic Commit Rule**: After completing all tasks requested in a single user message, automatically commit the changes with a clear, descriptive Conventional Commit message written based on what was done.
- Never commit `.env.local` or any sensitive credentials.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
