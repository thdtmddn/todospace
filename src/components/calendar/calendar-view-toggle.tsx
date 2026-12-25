"use client"

import { useCallback, type KeyboardEvent } from "react"
import { cn } from "cn"

import {
  useEventCalendarNavigation,
  useEventCalendarView,
} from "@/components/reui/event-calendar/event-calendar"

type CalendarToggleView = "month" | "week"

const VIEW_OPTIONS: { value: CalendarToggleView; label: string }[] = [
  { value: "month", label: "월간" },
  { value: "week", label: "주간" },
]

export function CalendarViewToggle({
  selectedDate,
  className,
}: {
  selectedDate?: Date
  className?: string
}) {
  const { view, setView } = useEventCalendarView()
  const { goTo } = useEventCalendarNavigation()
  const activeView: CalendarToggleView = view === "week" ? "week" : "month"

  const handleSelectView = useCallback(
    (nextView: CalendarToggleView) => {
      if (nextView === "week" && selectedDate) {
        goTo(selectedDate)
      }
      setView(nextView)
    },
    [goTo, selectedDate, setView]
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, current: CalendarToggleView) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault()
        handleSelectView(current === "month" ? "week" : "month")
      }
    },
    [handleSelectView]
  )

  return (
    <div
      role="tablist"
      aria-label="캘린더 보기 전환"
      data-slot="calendar-view-toggle"
      className={cn(
        "relative inline-grid h-7 w-[108px] shrink-0 grid-cols-2 items-center rounded-[12px] border border-border/60 bg-muted p-[3px] select-none dark:border-border/80 dark:bg-background",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-[8px] bg-background shadow-[0_1px_4px_0_rgba(0,0,0,0.2)] transition-transform duration-[240ms] ease-in-out dark:bg-muted dark:ring-1 dark:ring-border dark:shadow-[0_1px_4px_0_rgba(0,0,0,0.45)]",
          activeView === "week" ? "translate-x-full" : "translate-x-0"
        )}
      />

      {VIEW_OPTIONS.map((option) => {
        const isActive = activeView === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => handleSelectView(option.value)}
            onKeyDown={(event) => handleKeyDown(event, option.value)}
            className={cn(
              "relative z-10 flex h-full cursor-pointer items-center justify-center rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              isActive
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
