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
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import { flushSync } from "react-dom"
import { cn } from "cn"

import {
  groupTaskEventsByDay,
} from "@/components/calendar/calendar-day"
import {
  useTodoCalendarActions,
  useTodoCalendarSimple,
} from "@/components/calendar/todo-calendar-context"
import {
  TodoMonthCell,
  type MonthCellHandlers,
} from "@/components/calendar/todo-month-cell"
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
import { useHideDone } from "@/hooks/use-hide-done"
import { useToday } from "@/hooks/use-today"
import { formatDateKey } from "@/lib/date-key"
import type { CalendarTaskData } from "@/types/calendar"

/** 1.5x taller than the previous ~84px single-month row height */
const WEEK_ROW_HEIGHT = 128
/**
 * 처음에 그리는 주의 수와 한 번에 늘리는 수. jumpMargin은 이동한 주가 끝에
 * 이만큼 가까우면 범위를 새로 만든다는 뜻이다.
 */
const FULL_RANGE = { before: 12, after: 24, chunk: 12, jumpMargin: 4 }
/** 옆 패널은 열 때 화면이 멈추지 않게 적게 그린다. */
const SIMPLE_RANGE = { before: 7, after: 10, chunk: 6, jumpMargin: 6 }
const SCROLL_EDGE_ROWS = 4
const NO_TASKS: CalendarEvent<CalendarTaskData>[] = []

const subscribeToClock = () => () => {}
const noTodayKey = () => ""
const SYSTEM_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

/** 칸의 날짜 키. 기기의 시간대면 칸마다 TZDate를 만들지 않아도 값이 같다. */
function getCellKey(day: Date, timeZone: string) {
  return timeZone === SYSTEM_TIME_ZONE
    ? formatDateKey(day)
    : getDayKey(day, timeZone)
}

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect

function buildWeekStarts(startWeek: Date, weekCount: number): Date[] {
  const rows: Date[] = []
  for (let i = 0; i < weekCount; i++) {
    rows.push(addWeeks(startWeek, i))
  }
  return rows
}

export function TodoMonthView() {
  const instance = useEventCalendar<CalendarTaskData>()
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const actions = useTodoCalendarActions()
  const simple = useTodoCalendarSimple()
  const [hideDone] = useHideDone()
  const today = useToday()
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null)
  const [dragOverDayKey, setDragOverDayKey] = useState<string | null>(null)

  const anchorDate = useEventCalendarSelector((state) => state.date)
  const events = useEventCalendarSelector<
    CalendarTaskData,
    CalendarEvent<CalendarTaskData>[]
  >((state) => state.events)

  const todayKey = useSyncExternalStore(
    subscribeToClock,
    () => getCellKey(new Date(), settings.timeZone),
    noTodayKey
  )

  const weekStartsOn = settings.weekStartsOn
  const rangeConfig = simple ? SIMPLE_RANGE : FULL_RANGE

  const [range, setRange] = useState(() => {
    const baseWeek = startOfWeek(startOfDay(anchorDate), { weekStartsOn })
    return {
      startWeek: addWeeks(baseWeek, -rangeConfig.before),
      weekCount: rangeConfig.before + rangeConfig.after + 1,
    }
  })

  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const pendingPrependShiftRef = useRef(0)
  const didInitialScrollRef = useRef(false)
  const suppressScrollSyncRef = useRef(true)
  const prevAnchorTimeRef = useRef<number>(anchorDate.getTime())
  const lastScrollSyncedAnchorRef = useRef<number | null>(null)
  // Where the grid is, or is being scrolled to; restored after the page is hidden
  const savedScrollTopRef = useRef<number | null>(null)
  const smoothScrollTimerRef = useRef(0)
  // 옆 패널에서 이전/다음/오늘로 스크롤하는 중
  const navScrollingRef = useRef(false)
  const navFrameRef = useRef(0)

  // 칸에 넘기는 날짜는 범위가 바뀔 때만 새로 만든다.
  const weeks = useMemo(
    () =>
      buildWeekStarts(range.startWeek, range.weekCount).map((weekStart) =>
        Array.from({ length: 7 }, (_, i) => {
          const day = addDays(weekStart, i)
          return {
            day,
            time: day.getTime(),
            key: getCellKey(day, settings.timeZone),
          }
        })
      ),
    [range.startWeek, range.weekCount, settings.timeZone]
  )
  const tasksByDay = useMemo(() => groupTaskEventsByDay(events), [events])

  // 동작은 작업이 바뀔 때마다 새로 만들어지므로, 칸에는 늘 같은 객체를 주고
  // 부를 때 최신 것을 읽는다.
  const latestRef = useRef({ actions, settings })
  useIsoLayoutEffect(() => {
    latestRef.current = { actions, settings }
  })
  const [handlers] = useState<MonthCellHandlers>(() => ({
    selectDay: (day, event) =>
      latestRef.current.settings.onSlotClick?.(
        { date: day, allDay: true, view: "month" },
        event
      ),
    newTask: (day) => latestRef.current.actions.onNewTask(day),
    openTask: (taskId) => latestRef.current.actions.onOpenTaskDetail(taskId),
    changeStatus: (taskId, title, status) =>
      latestRef.current.actions.onStatusChange(taskId, title, status),
    rescheduleTask: (taskId, date) =>
      latestRef.current.actions.onRescheduleTask(taskId, date),
    deleteTask: (taskId) => latestRef.current.actions.onDeleteTask(taskId),
    dragOver: (day) =>
      setDragOverDayKey(getCellKey(day, latestRef.current.settings.timeZone)),
    dragLeave: (day) => {
      const key = getCellKey(day, latestRef.current.settings.timeZone)
      setDragOverDayKey((current) => (current === key ? null : current))
    },
    drop: (taskId, day) => {
      setDragOverDayKey(null)
      setDraggingTaskId(null)
      if (taskId) latestRef.current.actions.onMoveTask(taskId, day)
    },
    dragStart: setDraggingTaskId,
    dragEnd: () => {
      setDraggingTaskId(null)
      setDragOverDayKey(null)
    },
  }))

  const headerDays = useMemo(() => {
    const base =
      weeks[0]?.[0].day ?? startOfWeek(startOfDay(anchorDate), { weekStartsOn })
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

  // Cache Components hides this page with display:none while another route is
  // open, and the browser does not reliably keep scrollTop across that
  useIsoLayoutEffect(() => {
    const el = scrollContainerRef.current
    if (el && savedScrollTopRef.current !== null) {
      el.scrollTop = savedScrollTopRef.current
    }
  }, [])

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
    // 여기서 스크롤하면 배치 계산이 그리기와 한 작업에 묶인다. 옆 패널은
    // 다음 프레임(화면에 나오기 전)에만 옮겨 작업을 나눈다.
    if (!simple) el.scrollTop = targetTop
    savedScrollTopRef.current = targetTop
    didInitialScrollRef.current = true
    prevAnchorTimeRef.current = anchorDate.getTime()

    // Not cancelled on cleanup: the effect returns early when it runs again,
    // so scroll sync would stay suppressed
    requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = targetTop
      }
      requestAnimationFrame(() => {
        suppressScrollSyncRef.current = false
      })
    })
  }, [anchorDate, range.startWeek, simple, weekStartsOn])

  // Scroll smoothly when user clicks Today / Prev / Next in EventCalendarNav
  useEffect(() => {
    if (!didInitialScrollRef.current) return
    const nextAnchorTime = anchorDate.getTime()
    if (prevAnchorTimeRef.current === nextAnchorTime) return
    prevAnchorTimeRef.current = nextAnchorTime

    // 옆 패널의 '오늘'은 같은 달 안에서 스크롤한 뒤에도 옮겨야 하므로, 스크롤이
    // 만든 변화만 거른다.
    const isSameAsSynced = simple ? isSameDay : isSameMonth
    if (
      lastScrollSyncedAnchorRef.current !== null &&
      isSameAsSynced(
        new Date(lastScrollSyncedAnchorRef.current),
        anchorDate
      )
    ) {
      return
    }
    // The anchor moved without scrolling, so the synced month is stale
    lastScrollSyncedAnchorRef.current = null
    window.clearTimeout(smoothScrollTimerRef.current)

    if (simple) {
      // 연달아 눌러도 마지막 것만 남는다.
      window.cancelAnimationFrame(navFrameRef.current)
      // 다른 달은 1일이 있는 주를 맨 위에, 오늘은 처음 열 때처럼 한 줄 아래에 둔다.
      const isToday = isSameDay(anchorDate, new Date())
      const topWeek = startOfWeek(
        isToday ? anchorDate : startOfMonth(anchorDate),
        { weekStartsOn }
      )
      const offset = isToday ? 1 : 0
      const topRow =
        differenceInCalendarWeeks(topWeek, range.startWeek, { weekStartsOn }) -
        offset
      suppressScrollSyncRef.current = true
      navScrollingRef.current = true

      if (topRow < 1 || topRow > range.weekCount - rangeConfig.jumpMargin) {
        const top = (rangeConfig.before - offset) * WEEK_ROW_HEIGHT
        savedScrollTopRef.current = top
        navFrameRef.current = requestAnimationFrame(() => {
          flushSync(() =>
            setRange({
              startWeek: addWeeks(topWeek, -rangeConfig.before),
              weekCount: rangeConfig.before + rangeConfig.after + 1,
            })
          )
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = top
          }
          navFrameRef.current = requestAnimationFrame(() => {
            navScrollingRef.current = false
            suppressScrollSyncRef.current = false
          })
        })
        return
      }

      const top = topRow * WEEK_ROW_HEIGHT
      savedScrollTopRef.current = top
      scrollContainerRef.current?.scrollTo({ top, behavior: "smooth" })
      // 스크롤이 이어지는 동안에는 handleScroll이 이 시간을 다시 잰다.
      smoothScrollTimerRef.current = window.setTimeout(() => {
        navScrollingRef.current = false
        suppressScrollSyncRef.current = false
      }, 450)
      return
    }

    const targetWeek = startOfWeek(startOfDay(anchorDate), { weekStartsOn })
    const rowIndex = differenceInCalendarWeeks(targetWeek, range.startWeek, {
      weekStartsOn,
    })

    // The pending frames and timer are not cancelled on cleanup, which also
    // runs when the range changes or the page is hidden
    if (rowIndex < 2 || rowIndex > range.weekCount - rangeConfig.jumpMargin) {
      const nextStart = addWeeks(targetWeek, -rangeConfig.before)
      const top = (rangeConfig.before - 1) * WEEK_ROW_HEIGHT
      suppressScrollSyncRef.current = true
      savedScrollTopRef.current = top
      requestAnimationFrame(() => {
        setRange({
          startWeek: nextStart,
          weekCount: rangeConfig.before + rangeConfig.after + 1,
        })
        requestAnimationFrame(() => {
          const el = scrollContainerRef.current
          if (el) {
            el.scrollTop = top
          }
          requestAnimationFrame(() => {
            suppressScrollSyncRef.current = false
          })
        })
      })
      return
    }

    const el = scrollContainerRef.current
    if (el) {
      const top = Math.max(0, (rowIndex - 1) * WEEK_ROW_HEIGHT)
      suppressScrollSyncRef.current = true
      savedScrollTopRef.current = top
      el.scrollTo({ top, behavior: "smooth" })
      smoothScrollTimerRef.current = window.setTimeout(() => {
        suppressScrollSyncRef.current = false
      }, 450)
    }
  }, [
    anchorDate,
    range.startWeek,
    range.weekCount,
    rangeConfig,
    simple,
    weekStartsOn,
  ])

  const handleScroll = useCallback(() => {
    // 부드러운 스크롤이 끝나기 전에 주를 늘리면 도착할 자리가 어긋난다.
    if (navScrollingRef.current) {
      window.clearTimeout(smoothScrollTimerRef.current)
      smoothScrollTimerRef.current = window.setTimeout(() => {
        navScrollingRef.current = false
        suppressScrollSyncRef.current = false
      }, 150)
    }
    if (suppressScrollSyncRef.current) return
    const el = scrollContainerRef.current
    if (!el) return

    const { scrollTop, clientHeight, scrollHeight } = el
    // Hidden, or just restored to where it already was
    if (clientHeight === 0 || scrollTop === savedScrollTopRef.current) return
    savedScrollTopRef.current = scrollTop

    // Extend upward when scrolling near top edge
    if (scrollTop < SCROLL_EDGE_ROWS * WEEK_ROW_HEIGHT) {
      pendingPrependShiftRef.current += rangeConfig.chunk * WEEK_ROW_HEIGHT
      setRange((prev) => ({
        startWeek: addWeeks(prev.startWeek, -rangeConfig.chunk),
        weekCount: prev.weekCount + rangeConfig.chunk,
      }))
      return
    }

    // Extend downward when scrolling near bottom edge
    if (scrollHeight - (scrollTop + clientHeight) < SCROLL_EDGE_ROWS * WEEK_ROW_HEIGHT) {
      setRange((prev) => ({
        ...prev,
        weekCount: prev.weekCount + rangeConfig.chunk,
      }))
    }

    // Sync header month label seamlessly with the visible middle row
    const focalRow = Math.floor((scrollTop + clientHeight * 0.35) / WEEK_ROW_HEIGHT)
    const clampedRow = Math.max(0, Math.min(weeks.length - 1, focalRow))
    const focalWeekStart = weeks[clampedRow]?.[0].day
    if (!focalWeekStart) return

    // Pick mid-week (Wednesday) to represent the dominant month of that row
    const representativeDay = addDays(focalWeekStart, 3)
    if (!isSameMonth(representativeDay, anchorDate)) {
      lastScrollSyncedAnchorRef.current = representativeDay.getTime()
      instance.api.goTo(representativeDay)
    }
  }, [anchorDate, instance.api, rangeConfig, weeks])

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
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
          // 앞에 주를 붙일 때 직접 자리를 맞추므로 브라우저의 보정과 겹치지 않게 한다.
          simple && "[overflow-anchor:none]"
        )}
      >
        {weeks.map((days) => (
          <div
            key={days[0].time}
            role="row"
            className="grid h-32 grid-cols-7 border-b border-border/60"
          >
            {days.map(({ day, time, key }, colIndex) => {
              const tasks = tasksByDay.get(time) ?? NO_TASKS
              return (
                <TodoMonthCell
                  key={time}
                  day={day}
                  timeZone={
                    settings.timeZone === SYSTEM_TIME_ZONE
                      ? undefined
                      : settings.timeZone
                  }
                  locale={settings.locale}
                  tasks={tasks}
                  today={today}
                  isToday={key === todayKey}
                  isLastColumn={colIndex === 6}
                  dayClassName={viewConfig.dayClassName?.(day)}
                  isDragOver={dragOverDayKey === key}
                  draggingTaskId={
                    tasks.some((task) => task.id === draggingTaskId)
                      ? draggingTaskId
                      : null
                  }
                  hideDone={hideDone}
                  simple={simple}
                  handlers={handlers}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
