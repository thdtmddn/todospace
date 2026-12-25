"use client"

import { useMemo, useSyncExternalStore } from "react"
import { addDays, format } from "date-fns"
import { cn } from "cn"

import {
  EventCalendarViewContext,
  useEventCalendarDay,
  useEventCalendarSelector,
  useEventCalendarSettings,
  useEventCalendarViewConfig,
} from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarEvent } from "@/components/reui/event-calendar/event-calendar-event"
import {
  getDayKey,
  getRangeKey,
  toZoned,
  zonedStartOfDay,
} from "@/components/reui/event-calendar/event-calendar-lib"
import type { EventCalendarDateRange } from "@/components/reui/event-calendar/event-calendar-types"
import { ScrollArea } from "@/components/ui/scroll-area"

const subscribeToClock = () => () => {}
const noTodayKey = () => ""

function TodoWeekDayColumn({
  day,
  isLast,
}: {
  day: Date
  isLast: boolean
}) {
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const { segments, isToday } = useEventCalendarDay(day)

  const daySegments = useMemo(
    () => [...segments.allDay, ...segments.timed],
    [segments.allDay, segments.timed]
  )

  return (
    <div
      role="gridcell"
      data-slot="todo-week-day-column"
      data-today={isToday || undefined}
      onClick={(event) => {
        settings.onSlotClick?.({ date: day, allDay: true, view: "week" }, event)
      }}
      className={cn(
        "flex min-h-0 min-w-0 cursor-pointer flex-col overflow-hidden transition-colors",
        !isLast && "border-e border-border/60",
        isToday && "bg-primary/4",
        viewConfig.dayClassName?.(day)
      )}
    >
      <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
        <div className="flex flex-col gap-1.5 p-1.5">
          {daySegments.map((segment) => (
            <EventCalendarEvent
              key={segment.occurrence.key}
              segment={segment}
              className="min-h-7 py-1"
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

export function TodoWeekView() {
  const settings = useEventCalendarSettings()
  const visibleRange = useEventCalendarSelector<unknown, EventCalendarDateRange>(
    (state) => state.visibleRange,
    {
      isEqual: (a, b) => getRangeKey(a) === getRangeKey(b),
    }
  )

  const todayKey = useSyncExternalStore(
    subscribeToClock,
    () => getDayKey(new Date(), settings.timeZone),
    noTodayKey
  )

  const days = useMemo(() => {
    const result: Date[] = []
    let cursor = zonedStartOfDay(visibleRange.start, settings.timeZone)
    while (cursor < visibleRange.end && result.length < 7) {
      result.push(cursor)
      cursor = zonedStartOfDay(
        addDays(toZoned(cursor, settings.timeZone), 1),
        settings.timeZone
      )
    }
    return result
  }, [visibleRange, settings.timeZone])

  return (
    <EventCalendarViewContext.Provider value={{ view: "month" }}>
      <div
        role="grid"
        aria-label="주간 할 일 캘린더"
        data-slot="todo-week-view"
        className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border/60"
      >
        <div
          role="row"
          className="grid shrink-0 grid-cols-7 border-b border-border/60"
        >
          {days.map((day, index) => {
            const zoned = toZoned(day, settings.timeZone)
            const isToday = getDayKey(day, settings.timeZone) === todayKey

            return (
              <div
                key={day.getTime()}
                role="columnheader"
                onClick={(event) => {
                  settings.onSlotClick?.(
                    { date: day, allDay: true, view: "week" },
                    event
                  )
                }}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-muted-foreground",
                  index < days.length - 1 && "border-e border-border/60"
                )}
              >
                <span>
                  {format(zoned, "EEE", { locale: settings.locale })}
                </span>
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full tabular-nums",
                    isToday
                      ? "bg-primary text-primary-foreground font-light"
                      : "text-foreground"
                  )}
                >
                  {format(zoned, "d", { locale: settings.locale })}
                </span>
              </div>
            )
          })}
        </div>

        <div
          role="row"
          className="grid min-h-0 flex-1 grid-cols-7 overflow-hidden"
        >
          {days.map((day, index) => (
            <TodoWeekDayColumn
              key={day.getTime()}
              day={day}
              isLast={index === days.length - 1}
            />
          ))}
        </div>
      </div>
    </EventCalendarViewContext.Provider>
  )
}
