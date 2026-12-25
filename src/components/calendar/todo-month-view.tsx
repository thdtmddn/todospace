"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import {
  addDays,
  addWeeks,
  differenceInCalendarWeeks,
  format,
  getDate,
  getMonth,
  isSameMonth,
  startOfDay,
  startOfWeek,
} from "date-fns"
import { cn } from "cn"

import { useTodoCalendarActions } from "@/components/calendar/todo-calendar-context"
import {
  useEventCalendar,
  useEventCalendarSelector,
  useEventCalendarSettings,
  useEventCalendarViewConfig,
} from "@/components/reui/event-calendar/event-calendar"
import {
  getDayKey,
  toZoned,
} from "@/components/reui/event-calendar/event-calendar-lib"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { countSubtasks } from "@/lib/subtasks"
import type { CalendarTaskData } from "@/types/calendar"

/** 1.5x taller than the previous ~84px single-month row height */
const WEEK_ROW_HEIGHT = 128
const INITIAL_WEEKS_BEFORE = 12
const INITIAL_WEEKS_AFTER = 24
const EXTEND_WEEKS_CHUNK = 12
const SCROLL_EDGE_ROWS = 4

const subscribeToClock = () => () => {}
const noTodayKey = () => ""
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect

function buildWeekStarts(startWeek: Date, weekCount: number): Date[] {
  const rows: Date[] = []
  for (let i = 0; i < weekCount; i++) {
    rows.push(addWeeks(startWeek, i))
  }
  return rows
}

function getEventsForDay(
  events: CalendarEvent<CalendarTaskData>[],
  day: Date
): CalendarEvent<CalendarTaskData>[] {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)
  return events.filter((event) => event.start < dayEnd && event.end > dayStart)
}

export function TodoMonthView() {
  const instance = useEventCalendar<CalendarTaskData>()
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const { onStatusChange, onOpenTaskDetail, onMoveTask } =
    useTodoCalendarActions()
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null)
  const [dragOverDayKey, setDragOverDayKey] = useState<string | null>(null)

  const anchorDate = useEventCalendarSelector((state) => state.date)
  const events = useEventCalendarSelector<
    CalendarTaskData,
    CalendarEvent<CalendarTaskData>[]
  >((state) => state.events)

  const todayKey = useSyncExternalStore(
    subscribeToClock,
    () => getDayKey(new Date(), settings.timeZone),
    noTodayKey
  )

  const weekStartsOn = settings.weekStartsOn

  const [range, setRange] = useState(() => {
    const baseWeek = startOfWeek(startOfDay(anchorDate), { weekStartsOn })
    return {
      startWeek: addWeeks(baseWeek, -INITIAL_WEEKS_BEFORE),
      weekCount: INITIAL_WEEKS_BEFORE + INITIAL_WEEKS_AFTER + 1,
    }
  })

  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const pendingPrependShiftRef = useRef(0)
  const didInitialScrollRef = useRef(false)
  const suppressScrollSyncRef = useRef(true)
  const prevAnchorTimeRef = useRef<number>(anchorDate.getTime())
  const lastScrollSyncedAnchorRef = useRef<number | null>(null)

  const weeks = useMemo(
    () => buildWeekStarts(range.startWeek, range.weekCount),
    [range.startWeek, range.weekCount]
  )

  const headerDays = useMemo(() => {
    const base = weeks[0] ?? startOfWeek(startOfDay(anchorDate), { weekStartsOn })
    return Array.from({ length: 7 }, (_, i) => addDays(base, i))
  }, [weeks, anchorDate, weekStartsOn])

  // Preserve visual scroll position when prepending earlier weeks
  useIsoLayoutEffect(() => {
    if (pendingPrependShiftRef.current === 0) return
    const el = scrollContainerRef.current
    if (el) {
      el.scrollTop += pendingPrependShiftRef.current
    }
    pendingPrependShiftRef.current = 0
  }, [range.startWeek])

  // Initial scroll to the current week (centered nicely near top)
  useIsoLayoutEffect(() => {
    if (didInitialScrollRef.current) return
    const el = scrollContainerRef.current
    if (!el) return
    const targetWeek = startOfWeek(startOfDay(anchorDate), { weekStartsOn })
    const rowIndex = differenceInCalendarWeeks(targetWeek, range.startWeek, {
      weekStartsOn,
    })
    if (rowIndex < 0) return

    const targetTop = Math.max(0, (rowIndex - 1) * WEEK_ROW_HEIGHT)
    suppressScrollSyncRef.current = true
    el.scrollTop = targetTop
    didInitialScrollRef.current = true
    prevAnchorTimeRef.current = anchorDate.getTime()

    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = targetTop
      }
      raf2 = requestAnimationFrame(() => {
        suppressScrollSyncRef.current = false
      })
    })

    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [anchorDate, range.startWeek, weekStartsOn])

  // Scroll smoothly when user clicks Today / Prev / Next in EventCalendarNav
  useEffect(() => {
    if (!didInitialScrollRef.current) return
    const nextAnchorTime = anchorDate.getTime()
    if (prevAnchorTimeRef.current === nextAnchorTime) return
    prevAnchorTimeRef.current = nextAnchorTime

    if (
      lastScrollSyncedAnchorRef.current !== null &&
      isSameMonth(
        new Date(lastScrollSyncedAnchorRef.current),
        anchorDate
      )
    ) {
      return
    }

    const targetWeek = startOfWeek(startOfDay(anchorDate), { weekStartsOn })
    const rowIndex = differenceInCalendarWeeks(targetWeek, range.startWeek, {
      weekStartsOn,
    })

    if (rowIndex < 2 || rowIndex > range.weekCount - 4) {
      const nextStart = addWeeks(targetWeek, -INITIAL_WEEKS_BEFORE)
      suppressScrollSyncRef.current = true
      let raf2 = 0
      let raf3 = 0
      const raf1 = requestAnimationFrame(() => {
        setRange({
          startWeek: nextStart,
          weekCount: INITIAL_WEEKS_BEFORE + INITIAL_WEEKS_AFTER + 1,
        })
        raf2 = requestAnimationFrame(() => {
          const el = scrollContainerRef.current
          if (el) {
            el.scrollTop = Math.max(
              0,
              (INITIAL_WEEKS_BEFORE - 1) * WEEK_ROW_HEIGHT
            )
          }
          raf3 = requestAnimationFrame(() => {
            suppressScrollSyncRef.current = false
          })
        })
      })
      return () => {
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
        cancelAnimationFrame(raf3)
      }
    }

    const el = scrollContainerRef.current
    if (el) {
      suppressScrollSyncRef.current = true
      el.scrollTo({
        top: Math.max(0, (rowIndex - 1) * WEEK_ROW_HEIGHT),
        behavior: "smooth",
      })
      const timerId = window.setTimeout(() => {
        suppressScrollSyncRef.current = false
      }, 450)
      return () => window.clearTimeout(timerId)
    }
  }, [anchorDate, range.startWeek, range.weekCount, weekStartsOn])

  const handleScroll = useCallback(() => {
    if (suppressScrollSyncRef.current) return
    const el = scrollContainerRef.current
    if (!el) return

    const { scrollTop, clientHeight, scrollHeight } = el

    // Extend upward when scrolling near top edge
    if (scrollTop < SCROLL_EDGE_ROWS * WEEK_ROW_HEIGHT) {
      pendingPrependShiftRef.current += EXTEND_WEEKS_CHUNK * WEEK_ROW_HEIGHT
      setRange((prev) => ({
        startWeek: addWeeks(prev.startWeek, -EXTEND_WEEKS_CHUNK),
        weekCount: prev.weekCount + EXTEND_WEEKS_CHUNK,
      }))
      return
    }

    // Extend downward when scrolling near bottom edge
    if (scrollHeight - (scrollTop + clientHeight) < SCROLL_EDGE_ROWS * WEEK_ROW_HEIGHT) {
      setRange((prev) => ({
        ...prev,
        weekCount: prev.weekCount + EXTEND_WEEKS_CHUNK,
      }))
    }

    // Sync header month label seamlessly with the visible middle row
    const focalRow = Math.floor((scrollTop + clientHeight * 0.35) / WEEK_ROW_HEIGHT)
    const clampedRow = Math.max(0, Math.min(weeks.length - 1, focalRow))
    const focalWeekStart = weeks[clampedRow]
    if (!focalWeekStart) return

    // Pick mid-week (Wednesday) to represent the dominant month of that row
    const representativeDay = addDays(focalWeekStart, 3)
    if (!isSameMonth(representativeDay, anchorDate)) {
      lastScrollSyncedAnchorRef.current = representativeDay.getTime()
      instance.api.goTo(representativeDay)
    }
  }, [anchorDate, instance.api, weeks])

  return (
    <div
      role="grid"
      aria-label="연속 월간 할 일 캘린더"
      data-slot="todo-continuous-month-view"
      className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border/60"
    >
      <div
        role="row"
        className="grid shrink-0 grid-cols-7 border-b border-border/60 bg-card/95"
      >
        {headerDays.map((day) => (
          <div
            key={day.getTime()}
            role="columnheader"
            className="truncate px-2.5 py-1.5 text-xs font-medium text-muted-foreground"
          >
            {format(toZoned(day, settings.timeZone), "EEE", {
              locale: settings.locale,
            })}
          </div>
        ))}
      </div>

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {weeks.map((weekStart) => {
          const days = Array.from({ length: 7 }, (_, i) =>
            addDays(weekStart, i)
          )

          return (
            <div
              key={weekStart.getTime()}
              role="row"
              className="grid h-32 grid-cols-7 border-b border-border/60"
            >
              {days.map((day, colIndex) => {
                const zoned = toZoned(day, settings.timeZone)
                const dayKey = getDayKey(day, settings.timeZone)
                const isToday = dayKey === todayKey
                const isFirstOfMonth = getDate(zoned) === 1
                const isAlternateMonth = getMonth(zoned) % 2 === 1
                const dayTasks = getEventsForDay(events, day)

                return (
                  <div
                    key={day.getTime()}
                    role="gridcell"
                    data-slot="todo-month-cell"
                    data-today={isToday || undefined}
                    onClick={(event) => {
                      settings.onSlotClick?.(
                        { date: day, allDay: true, view: "month" },
                        event
                      )
                    }}
                    onDragOver={(event) => {
                      event.preventDefault()
                      event.dataTransfer.dropEffect = "move"
                      if (dragOverDayKey !== dayKey) {
                        setDragOverDayKey(dayKey)
                      }
                    }}
                    onDragLeave={(event) => {
                      if (
                        !event.currentTarget.contains(
                          event.relatedTarget as Node | null
                        )
                      ) {
                        setDragOverDayKey((current) =>
                          current === dayKey ? null : current
                        )
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault()
                      const taskId = event.dataTransfer.getData("text/plain")
                      setDragOverDayKey(null)
                      setDraggingTaskId(null)
                      if (taskId) {
                        onMoveTask(taskId, day)
                      }
                    }}
                    className={cn(
                      "flex min-h-0 min-w-0 cursor-pointer flex-col gap-1 overflow-hidden p-1.5 transition-colors hover:bg-accent/25",
                      colIndex < 6 && "border-e border-border/60",
                      isAlternateMonth && "bg-muted/15",
                      isToday && "bg-primary/5",
                      viewConfig.dayClassName?.(day),
                      dragOverDayKey === dayKey &&
                        "bg-primary/10 ring-2 ring-inset ring-primary/60"
                    )}
                  >
                    <div className="flex shrink-0 items-center gap-1 px-0.5">
                      {isFirstOfMonth ? (
                        <span className="text-xs font-medium text-muted-foreground">
                          {format(zoned, "M월", { locale: settings.locale })}
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "flex size-5 items-center justify-center rounded-full text-xs tabular-nums",
                          isToday
                            ? "bg-primary text-primary-foreground font-light"
                            : isFirstOfMonth
                              ? "font-medium text-foreground"
                              : "text-foreground/85"
                        )}
                      >
                        {format(zoned, "d", { locale: settings.locale })}
                      </span>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {dayTasks.map((task) => {
                        const status = task.data?.status ?? "todo"
                        const isDone = status === "done"
                        const subtaskCounts = countSubtasks(
                          task.data?.subtasks ?? []
                        )

                        return (
                          <div
                            key={task.id}
                            role="button"
                            tabIndex={0}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData("text/plain", task.id)
                              event.dataTransfer.effectAllowed = "move"
                              setDraggingTaskId(task.id)
                            }}
                            onDragEnd={() => {
                              setDraggingTaskId(null)
                              setDragOverDayKey(null)
                            }}
                            onClick={(event) => {
                              event.stopPropagation()
                              settings.onSlotClick?.(
                                { date: day, allDay: true, view: "month" },
                                event
                              )
                              onOpenTaskDetail(task.id)
                            }}
                            onKeyDown={(event) => {
                              if (
                                event.target === event.currentTarget &&
                                (event.key === "Enter" || event.key === " ")
                              ) {
                                event.preventDefault()
                                event.stopPropagation()
                                onOpenTaskDetail(task.id)
                              }
                            }}
                            className={cn(
                              "flex min-w-0 cursor-grab items-center gap-1.5 rounded-md bg-background/80 px-1.5 py-1 text-card-foreground inset-ring inset-ring-border outline-none transition-colors hover:bg-accent/70 active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-background/70 dark:hover:bg-accent/70",
                              draggingTaskId === task.id && "opacity-45"
                            )}
                          >
                            <TaskStatusCheckbox
                              status={status}
                              taskTitle={task.title}
                              compact
                              onStatusChange={(nextStatus) =>
                                onStatusChange(task.id, task.title, nextStatus)
                              }
                            />
                            <span
                              className={cn(
                                "min-w-0 flex-1 truncate text-xs font-medium",
                                isDone && "text-muted-foreground line-through"
                              )}
                            >
                              {task.title}
                            </span>
                            {subtaskCounts.total > 0 ? (
                              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                {subtaskCounts.completed}/{subtaskCounts.total}
                              </span>
                            ) : null}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
