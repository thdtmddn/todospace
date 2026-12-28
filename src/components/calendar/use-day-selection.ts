import { useCallback } from "react"
import { isSameDay, startOfDay } from "date-fns"

import type {
  EventCalendarOccurrence,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types"
import type { CalendarTaskData } from "@/types/calendar"

/** 달력에서 날짜를 고르고 작업을 여는 동작. 캘린더 탭과 옆 패널이 함께 쓴다. */
export function useDaySelection({
  selectedDate,
  setSelectedDate,
  openTask,
}: {
  selectedDate: Date
  setSelectedDate: (date: Date) => void
  openTask: (taskId: string) => void
}) {
  const onSlotClick = useCallback(
    (slot: EventCalendarSlotInfo) => {
      setSelectedDate(startOfDay(slot.date))
    },
    [setSelectedDate]
  )

  const onEventClick = useCallback(
    (occurrence: EventCalendarOccurrence<CalendarTaskData>) => {
      setSelectedDate(startOfDay(occurrence.start))
      openTask(occurrence.event.id)
    },
    [openTask, setSelectedDate]
  )

  const dayClassName = useCallback(
    (day: Date) =>
      isSameDay(day, selectedDate)
        ? "bg-accent/45 ring-1 ring-inset ring-ring/40"
        : undefined,
    [selectedDate]
  )

  return { onSlotClick, onEventClick, dayClassName }
}
