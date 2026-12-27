# CLAUDE.md

Product goals and the tech stack live in README.md. Coding/Supabase rules and Git conventions live in AGENTS.md:

@AGENTS.md

## Commands

Beyond the `dev` / `lint` / `build` scripts listed in AGENTS.md:

```bash
npx eslint src/lib/books.ts         # lint a single file
npx next typegen && npx tsc --noEmit  # type check without a full build
```

There is no test framework or test script, so there is no way to run a single test. Verification is lint, build, and checking the behavior in the browser.

## Architecture

### Data flow

- `src/lib/{books,projects,calendar-tasks}.ts` hold all queries and row-to-domain mapping. Every function that touches the database takes a `SupabaseClient<Database>` argument, so the same module serves both server reads and browser writes.
- Reads happen in async Server Components with the server client, then go to Client Components as `initial*` props.
- Writes go straight from Client Components to Supabase with the browser client. There are no Server Actions or Route Handlers. After a write the component calls `router.refresh()`; calendar edits also update local state first and roll back with a toast on failure.
- `src/app/layout.tsx` renders the sidebar and header through `*-server.tsx` wrappers that fetch books and projects themselves, separately from the pages.

### Cache Components

`next.config.ts` enables `cacheComponents` and `partialPrefetching`:

- Data that depends on cookies, params or Supabase must be awaited inside a `<Suspense>` boundary. Pages follow a `Page` → `Suspense` (skeleton) → async `*Section` pattern.
- Routes you navigate away from are kept mounted (React `<Activity>`), so client state survives navigation and `router.refresh()`. State seeded from props does not resync by itself. The Books list and the calendar compare the incoming props and resync their state (the calendar keeps its own `events` state for optimistic updates and resets it when a new `initialTasks` arrives), while the book detail's tab selector remounts with a `key` built from the data.

### Calendar

- `components/calendar/todo-calendar.tsx` owns the calendar's task state and mutations. It wraps ReUI's `EventCalendar`, but the month and week views are custom (`todo-month-view.tsx`, `todo-week-view.tsx`) and receive actions through `todo-calendar-context.tsx`. Outside the calendar, `components/tasks/task-list.tsx` (home and project pages), `components/new-task-dialog.tsx` and `components/search/` write through `src/hooks/use-task-actions.ts`, which also gives the '다시 시도' and '되돌리기' toasts.
- Tasks are mapped to all-day `CalendarEvent<CalendarTaskData>` objects. `scheduled_date` is a `yyyy-MM-dd` string; convert it with `lib/date-key.ts`. It is `null` for undated tasks: those carry `data.unscheduled` and are listed under "날짜 없음" below the grid, unless they have a due date. `scheduled_date` places a task on the calendar; `due_date` (마감일) is separate: a task with only a due date is shown on that day with a 마감 marker (`scheduled_date` stays `null`), and due dates also count toward 오늘 and 지난 일 (`lib/task-lists.ts`). `lib/quick-add.ts` reads dates from typed text: "내일" sets `scheduled_date`, "내일까지" sets `due_date`.
- The sidebar's "new task" button opens the detail dialog in place (`components/new-task-dialog.tsx`), preselecting the project on `/projects/[projectId]`. On `/calendar` it asks the calendar through the small external store in `lib/new-task-request.ts` instead, so the selected date is used. Alt+N opens the new task dialog, and Ctrl+K opens search.
- Subtasks are a tree in the UI and `parent_id` + `depth` rows in the database, limited to `MAX_SUBTASK_DEPTH` (5). `syncTaskSubtasks` deletes removed rows and upserts the rest one depth at a time so parents exist first. Status changes go through `applyStatusChange` / `reconcileTaskTree` in `lib/subtasks.ts`: completing a task cascades down to its children, finishing all children completes the parent, and reopening a child sets its done ancestors to `in_progress`. Project progress counts the lowest-level items (`countTaskLeaves`).
- In `task-detail-dialog.tsx`, every way of closing (Esc, Ctrl+Enter, the save button, clicking outside) **saves**, and there is no X button. Unchanged content writes nothing. Tasks are deleted only from the right-click menu (`components/tasks/task-context-menu.tsx`).

### Database

- Keep `src/types/database.ts` in step with `supabase/migrations/`.
- The app has no sign-in yet. Rows are written with `user_id = null`, and the migrations let `anon` read and write those rows on every table as a temporary policy until sign-in exists.
- Books reads fall back to `DEFAULT_BOOKS` / `DEFAULT_BOOK_SUBJECTS` when the tables are missing, so seeing that data does not prove the database is connected.

## UI conventions

- shadcn uses the `base-nova` style, built on Base UI: compose with the `render` prop, not `asChild`. Pass `nativeButton={false}` only when `render` produces something other than a `<button>`.
- Add ReUI items through the registry in `components.json`: `npx shadcn@latest add @reui/<name>`.
- User-facing text is Korean. The default theme is dark.
