import { addDays, startOfDay } from "date-fns"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { formatDateKey, parseDateKey } from "@/lib/date-key"
import {
  isOverdue,
  sortTasks,
  type TaskDates,
} from "@/lib/task-lists"
import type { CalendarTaskData } from "@/types/calendar"

type TaskEvent = CalendarEvent<CalendarTaskData>

/** 저장된 날짜. 달력에 놓인 자리(start)와 다를 수 있다. */
export function getTaskDates(event: TaskEvent): TaskDates {
  return {
    status: event.data?.status ?? "todo",
    scheduledDate: event.data?.unscheduled ? null : formatDateKey(event.start),
    dueDate: event.data?.dueDate,
  }
}

/**
 * 달력에 그릴 작업. 예정일이 없으면 마감일 칸에 놓고, 둘 다 없으면 뺀다.
 * unscheduled는 그대로라서 저장할 때 예정일이 생기지 않는다.
 */
export function placeTaskEvents(events: readonly TaskEvent[]): TaskEvent[] {
  return events.flatMap((event) => {
    if (!event.data?.unscheduled) return [event]
    if (!event.data.dueDate) return []
    const start = parseDateKey(event.data.dueDate)
    return [{ ...event, start, end: addDays(start, 1) }]
  })
}

/** 미완료 먼저, 그다음 우선순위. */
export function sortTaskEvents(events: readonly TaskEvent[]): TaskEvent[] {
  return sortTasks(events, (event) => ({
    status: event.data?.status ?? "todo",
    priority: event.data?.priority,
  }))
}

/** 이 날이 작업의 마감일인지. 달력 칸에 '마감'을 붙인다. */
export function isDueOn(event: TaskEvent, day: Date): boolean {
  return event.data?.dueDate === formatDateKey(day)
}

function isPlacedOn(event: TaskEvent, day: Date): boolean {
  const dayStart = startOfDay(day)
  return event.start < addDays(dayStart, 1) && event.end > dayStart
}

/**
 * 예정일이 따로 있는 작업의 마감일 칸. 끌어 옮기면 예정일이 바뀌므로
 * 여기서는 끌 수 없게 한다.
 */
export function isDueCopy(event: TaskEvent, day: Date): boolean {
  return !event.data?.unscheduled && !isPlacedOn(event, day)
}

/** 그날 예정된 작업과 그날이 마감인 작업. */
export function getTaskEventsForDay(
  events: readonly TaskEvent[],
  day: Date
): TaskEvent[] {
  return sortTaskEvents(
    events.filter((event) => isPlacedOn(event, day) || isDueOn(event, day))
  )
}

/** 지난 날짜에 끝내지 않은 작업이 남았는지. today는 useToday()의 값. */
export function hasOverdueTask(
  day: Date,
  dayTasks: readonly TaskEvent[],
  today: string | null
): boolean {
  if (!today) return false
  const todayDate = parseDateKey(today)
  return dayTasks.some((task) =>
    isOverdue(day, task.data?.status ?? "todo", todayDate)
  )
}
