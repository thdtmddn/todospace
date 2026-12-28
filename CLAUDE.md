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
- `src/app/(desktop)/layout.tsx` renders the sidebar and header through `*-server.tsx` wrappers that fetch books and projects themselves, separately from the pages. `src/app/m/layout.tsx` does the same for the mobile dialogs.

### Desktop and mobile

Phones get a separate UI at the same URLs. The design is in `docs/mobile-ui.md`.

- `src/proxy.ts` checks the user agent and rewrites phone requests to the internal `/m/...` routes. Opening `/m/...` directly redirects to the public path. Tablets and PCs use the desktop UI. The `todospace-view=desktop` cookie (`lib/view-mode.ts`, 'PC 화면으로 보기' in the account menu) forces the desktop UI on a phone. To see the mobile UI in development, emulate a phone user agent; narrowing the window is not enough.
- `src/app/(desktop)` and `src/app/m` are two root layouts that share `src/app/app-document.tsx`. **A new page or feature needs both.** Links always use the public path. Use `useAppPathname()` instead of `usePathname()`, which can return the internal `/m` path.
- Screens differ, logic does not: put state and mutations in `src/hooks` (`use-task-list`, `use-calendar-tasks`, `use-task-detail-form`, `use-item-actions`, `use-quick-add`) and use them from both UIs. Mobile-only components are in `src/components/mobile`.
- Shared `ui` components grow to touch size through the `mobile:` Tailwind variant, which matches under `<html data-ui="mobile">`.
- Unknown URLs are handled by a `[...missing]` page in each root layout, which renders the not-found view with status 200.

### Cache Components

`next.config.ts` enables `cacheComponents` and `partialPrefetching`:

- Data that depends on cookies, params or Supabase must be awaited inside a `<Suspense>` boundary. Pages follow a `Page` → `Suspense` (skeleton) → async `*Section` pattern.
- Routes you navigate away from are kept mounted (React `<Activity>`), so client state survives navigation and `router.refresh()`. State seeded from props does not resync by itself. The Books list and the calendar compare the incoming props and resync their state (the calendar keeps its own `events` state for optimistic updates and resets it when a new `initialTasks` arrives), while the book detail's tab selector remounts with a `key` built from the data.

### Calendar

- `src/hooks/use-calendar-tasks.ts` owns the calendar's task state and mutations for both UIs. On desktop, `components/calendar/todo-calendar.tsx` wraps ReUI's `EventCalendar`, but the month and week views are custom (`todo-month-view.tsx`, `todo-week-view.tsx`) and receive actions through `todo-calendar-context.tsx`. Outside the calendar, `components/tasks/task-list.tsx` (home and project pages), `components/new-task-dialog.tsx` and `components/search/` write through `src/hooks/use-task-actions.ts`, which also gives the '다시 시도' and '되돌리기' toasts.
- Tasks are mapped to all-day `CalendarEvent<CalendarTaskData>` objects. `scheduled_date` is a `yyyy-MM-dd` string; convert it with `lib/date-key.ts`. It is `null` for undated tasks: those carry `data.unscheduled` and are listed under "날짜 없음" below the grid, unless they have a due date. `scheduled_date` places a task on the calendar; `due_date` (마감일) is separate: a task with only a due date is shown on that day with a 마감 marker (`scheduled_date` stays `null`), and due dates also count toward 오늘 and 지난 일 (`lib/task-lists.ts`). `lib/quick-add.ts` reads dates from typed text: "내일" sets `scheduled_date`, "내일까지" sets `due_date`.
- The sidebar's "new task" button opens the detail dialog in place (`components/new-task-dialog.tsx`), preselecting the project on `/projects/[projectId]`. On `/calendar` it asks the calendar through the small external store in `lib/new-task-request.ts` instead, so the selected date is used. Alt+N opens the new task dialog, and Ctrl+K opens search.
- `components/calendar/calendar-panel.tsx` is a simplified calendar that slides in from the right edge on every desktop page except `/calendar`; phones do not have it. It is mounted in the desktop layout, uses `useCalendarTasks`, and shows the month view in `simple` mode (`todo-calendar-context.tsx`): no week view, checkbox, completed tasks, right-click menu or double-click. Top-level task cards (`components/tasks/draggable-task.tsx`) can be dragged onto a day or onto the quick drop cells in its header, and so can the cards in the list beside or below the grid (`calendar-task-card.tsx`, also on `/calendar`); `lib/task-drag.ts` holds the task being dragged. A panel opened by a drag closes once the mouse is outside it (a drag that ends over the panel leaves it open until the mouse moves out, and it waits while another popup is showing); one opened by the user stays until an outside click or Esc.
- Keep opening the panel cheap: when the main thread blocks for long during a drag, Chrome stops sending drag events and the drop is lost. That is why the calendar mounts through `useDeferredValue` and the month cells (`todo-month-cell.tsx`) are memoized with stable handlers.
- Subtasks are a tree in the UI and `parent_id` + `depth` rows in the database, limited to `MAX_SUBTASK_DEPTH` (5). `syncTaskSubtasks` deletes removed rows and upserts the rest one depth at a time so parents exist first. Status changes go through `applyStatusChange` / `reconcileTaskTree` in `lib/subtasks.ts`: completing a task cascades down to its children, finishing all children completes the parent, and reopening a child sets its done ancestors to `in_progress`. Project progress counts the lowest-level items (`countTaskLeaves`).
- In `task-detail-dialog.tsx`, every way of closing (Esc, Ctrl+Enter, the save button, clicking outside) **saves**, and there is no X button. Unchanged content writes nothing. Tasks are deleted only from the right-click menu (`components/tasks/task-context-menu.tsx`). The mobile `task-detail-sheet.tsx` shares the form hook and also saves on every close; its menu opens by long press or a left swipe (`task-action-sheet.tsx`).

### Database

- Keep `src/types/database.ts` in step with `supabase/migrations/`.
- The app has no sign-in yet. Rows are written with `user_id = null`, and the migrations let `anon` read and write those rows on every table as a temporary policy until sign-in exists.
- Books reads fall back to `DEFAULT_BOOKS` / `DEFAULT_BOOK_SUBJECTS` when the tables are missing, so seeing that data does not prove the database is connected.

## UI conventions

- shadcn uses the `base-nova` style, built on Base UI: compose with the `render` prop, not `asChild`. Pass `nativeButton={false}` only when `render` produces something other than a `<button>`.
- Add ReUI items through the registry in `components.json`: `npx shadcn@latest add @reui/<name>`.
- User-facing text is Korean. The default theme is dark.
