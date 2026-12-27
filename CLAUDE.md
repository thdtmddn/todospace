# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Product goals live in README.md. Tech stack, coding/Supabase rules and Git conventions live in AGENTS.md:

@AGENTS.md

**Before starting any task, check that Docker Desktop, the local Supabase stack and the dev server are all running, and start whatever is not** (see "Before Starting Any Task" in AGENTS.md). Development uses the local database; only the `publish` deployment uses the production one.

## Commands

Beyond the `dev` / `lint` / `build` scripts listed in AGENTS.md:

```bash
npm install
cp .env.example .env.local          # then fill in the local Supabase URL and publishable key
npx eslint src/lib/books.ts         # lint a single file
npx next typegen && npx tsc --noEmit  # type check without a full build
```

There is no test framework or test script, so there is no way to run a single test. Verification is lint, build, and checking the behavior in the browser.

## Architecture

### Data flow

- `src/lib/{books,projects,calendar-tasks}.ts` hold all queries and row-to-domain mapping. Every function takes a `SupabaseClient<Database>` argument, so the same module serves both server reads and browser writes.
- Reads happen in async Server Components with the server client, then go to Client Components as `initial*` props.
- Writes go straight from Client Components to Supabase with the browser client. There are no Server Actions or Route Handlers. After a write the component calls `router.refresh()`; calendar edits also update local state first and roll back with a toast on failure.
- `src/app/layout.tsx` renders the sidebar and header through `*-server.tsx` wrappers that fetch books and projects themselves, separately from the pages.

### Cache Components

`next.config.ts` enables `cacheComponents` and `partialPrefetching`:

- Data that depends on cookies, params or Supabase must be awaited inside a `<Suspense>` boundary. Pages follow a `Page` → `Suspense` (skeleton) → async `*Section` pattern.
- Routes you navigate away from are kept mounted (React `<Activity>`), so client state survives navigation and `router.refresh()`. State seeded from props does not resync by itself: the Books pages force a remount with a `key` built from the data, while the calendar keeps its own `events` state for optimistic updates and resets it when a new `initialTasks` arrives.

### Calendar

- `components/calendar/todo-calendar.tsx` owns the task state and every mutation. It wraps ReUI's `EventCalendar`, but the month and week views are custom (`todo-month-view.tsx`, `todo-week-view.tsx`) and receive actions through `todo-calendar-context.tsx`.
- Tasks are mapped to all-day `CalendarEvent<CalendarTaskData>` objects. `scheduled_date` is a `yyyy-MM-dd` string; convert it with `lib/date-key.ts`. It is `null` for undated tasks: those carry `data.unscheduled`, are kept out of the calendar grid and listed under "날짜 없음" below it.
- The sidebar's "new task" button opens the detail dialog in place (`components/new-task-dialog.tsx`), preselecting the project on `/projects/[projectId]`. On `/calendar` it asks the calendar through the small external store in `lib/new-task-request.ts` instead, so the selected date is used.
- Subtasks are a tree in the UI and `parent_id` + `depth` rows in the database, limited to `MAX_SUBTASK_DEPTH` (5). `syncTaskSubtasks` deletes removed rows and upserts the rest one depth at a time so parents exist first.
- In `task-detail-dialog.tsx`, Esc and Ctrl+Enter both **save** and close; the X button closes without saving.

### Database

- `supabase/migrations/` creates every table: `projects`, `tasks`, `subtasks` and the `task_status` enum, then `books` and `book_tabs`. Keep `src/types/database.ts` in step with it.
- The app has no sign-in yet. Rows are written with `user_id = null`, and the books migration lets `anon` read and write those rows as a temporary preview policy.
- Books reads fall back to `DEFAULT_BOOKS` / `DEFAULT_BOOK_SUBJECTS` when the tables are missing, so seeing that data does not prove the database is connected.

## UI conventions

- shadcn uses the `base-nova` style, built on Base UI: compose with the `render` prop, not `asChild`. Pass `nativeButton={false}` only when `render` produces something other than a `<button>`.
- Add ReUI items through the registry in `components.json`: `npx shadcn@latest add @reui/<name>`.
- `cn` comes from the `cn` package (re-exported by `lib/utils.ts`).
- User-facing text is Korean. The default theme is dark.
