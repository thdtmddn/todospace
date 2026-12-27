"use client"

import { useRef, useState, type PointerEvent } from "react"
import { format, isSameDay, isSameMonth } from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"

import {
  getTaskEventsForDay,
  hasOverdueTask,
} from "@/components/calendar/calendar-day"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { getGridDays, type CalendarSpan } from "@/lib/calendar-grid"
import { formatDateKey } from "@/lib/date-key"
import type { CalendarTaskData, TaskPriority } from "@/types/calendar"

/** 이만큼 옆으로 밀면 이전·다음으로 넘어간다. */
const SWIPE_DISTANCE = 40
/** 이보다 많이 움직인 손가락은 날짜를 누른 것이 아니다. */
const TAP_SLOP = 10
const MAX_DOTS = 3
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"]

const DOT_CLASS_NAME: Record<TaskPriority, string> = {
  high: "bg-red-500",
  medium: "bg-amber-500",
  low: "bg-blue-500",
  none: "bg-muted-foreground",
}

/** 날짜 아래의 점. 끝내지 않은 작업은 우선순위 색, 다 끝냈으면 옅은 점 하나. */
function DayDots({
  tasks,
  hideDone,
}: {
  tasks: CalendarEvent<CalendarTaskData>[]
  hideDone: boolean
}) {
  const open = tasks.filter((task) => task.data?.status !== "done")
  const more = open.length - MAX_DOTS

  return (
    <span aria-hidden="true" className="flex h-2.5 items-center gap-0.5">
      {open.slice(0, MAX_DOTS).map((task) => (
        <span
          key={task.id}
          className={cn(
            "size-[5px] rounded-full",
            DOT_CLASS_NAME[task.data?.priority ?? "none"]
          )}
        />
      ))}
      {more > 0 ? (
        <span className="text-[10px] leading-none text-muted-foreground tabular-nums">
          +{more}
        </span>
      ) : null}
      {!hideDone && open.length === 0 && tasks.length > 0 ? (
        <span className="size-[5px] rounded-full bg-muted-foreground/40" />
      ) : null}
    </span>
  )
}

/** 점으로 표시한 달력. 옆으로 밀면 onStep으로 이전·다음을 알린다. */
export function CalendarGrid({
  span,
  selectedDate,
  today,
  events,
  hideDone,
  onSelect,
  onStep,
}: {
  span: CalendarSpan
  /** 보이는 달(주)은 선택한 날짜가 정한다. */
  selectedDate: Date
  /** yyyy-MM-dd */
  today: string
  /** 달력에 놓인 작업 (gridEvents) */
  events: CalendarEvent<CalendarTaskData>[]
  hideDone: boolean
  onSelect: (day: Date) => void
  onStep: (step: 1 | -1) => void
}) {
  const days = getGridDays(selectedDate, span)
  const weeks = Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7)
  )

  // 보이는 날짜가 바뀌면 옮겨 간 방향에서 미끄러져 들어온다.
  const pageKey = `${span}:${formatDateKey(days[0])}`
  const [page, setPage] = useState({
    key: pageKey,
    span,
    first: days[0].getTime(),
    slide: 0,
  })
  if (page.key !== pageKey) {
    setPage({
      key: pageKey,
      span,
      first: days[0].getTime(),
      slide: page.span !== span ? 0 : Math.sign(days[0].getTime() - page.first),
    })
  }

  const startRef = useRef<{ id: number; x: number; y: number } | null>(null)
  /** 민 손가락을 뗄 때 따라오는 click이 날짜를 고르지 않게 한다. */
  const swipedRef = useRef(false)

  const handlePointerUp = (event: PointerEvent) => {
    const start = startRef.current
    if (!start || start.id !== event.pointerId) return
    startRef.current = null
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.hypot(dx, dy) <= TAP_SLOP) return
    swipedRef.current = true
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      onStep(dx < 0 ? 1 : -1)
    }
  }

  return (
    <div
      role="grid"
      aria-label={span === "month" ? "월간 달력" : "주간 달력"}
      className="shrink-0 touch-none short:touch-pan-y overflow-hidden border-b border-border px-2 pb-0.5 select-none"
      onPointerDown={(event) => {
        swipedRef.current = false
        startRef.current = event.isPrimary
          ? { id: event.pointerId, x: event.clientX, y: event.clientY }
          : null
      }}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        startRef.current = null
      }}
      onKeyDown={() => {
        swipedRef.current = false
      }}
      onClickCapture={(event) => {
        if (!swipedRef.current) return
        swipedRef.current = false
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <div role="row" className="grid h-[18px] grid-cols-7 items-center">
        {WEEKDAYS.map((weekday) => (
          <span
            key={weekday}
            role="columnheader"
            className="text-center text-[11px] text-muted-foreground"
          >
            {weekday}
          </span>
        ))}
      </div>
      <div
        key={pageKey}
        role="rowgroup"
        onAnimationEnd={() => {
          // 화면을 벗어났다 돌아올 때 다시 재생되지 않게 지운다.
          setPage((current) => ({ ...current, slide: 0 }))
        }}
        className={cn(
          page.slide !== 0 &&
            "animate-in duration-150 fade-in-0 motion-reduce:animate-none",
          page.slide > 0 && "slide-in-from-right-8",
          page.slide < 0 && "slide-in-from-left-8"
        )}
      >
        {weeks.map((week) => (
          <div
            key={formatDateKey(week[0])}
            role="row"
            className="grid grid-cols-7"
          >
            {week.map((day) => {
              const key = formatDateKey(day)
              const tasks = getTaskEventsForDay(events, day)
              const selected = isSameDay(day, selectedDate)
              const isToday = key === today
              const outside =
                span === "month" && !isSameMonth(day, selectedDate)

              return (
                <div key={key} role="gridcell" aria-selected={selected}>
                  <button
                    type="button"
                    aria-label={`${format(day, "M월 d일 EEEE", { locale: ko })}, 할 일 ${tasks.length}개`}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => onSelect(day)}
                    className={cn(
                      "flex w-full flex-col items-center justify-center gap-0.5 rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      span === "month" ? "h-11 short:h-9 short:gap-0" : "h-14",
                      selected && "bg-accent ring-1 ring-ring/60 ring-inset"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full text-sm tabular-nums",
                        isToday
                          ? "bg-primary font-medium text-primary-foreground"
                          : hasOverdueTask(day, tasks, today)
                            ? "font-semibold text-destructive"
                            : outside && "text-muted-foreground",
                        outside && !isToday && "opacity-60"
                      )}
                    >
                      {day.getDate()}
                    </span>
                    <span className={cn("flex", outside && "opacity-50")}>
                      <DayDots tasks={tasks} hideDone={hideDone} />
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
