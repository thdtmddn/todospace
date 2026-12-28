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

export function getTaskEventsForDay(
  events: readonly TaskEvent[],
  day: Date
): TaskEvent[] {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)
  return sortTaskEvents(
    events.filter((event) => event.start < dayEnd && event.end > dayStart)
  )
}

/**
 * 날짜(자정의 getTime)별 작업. 달력 칸마다 전체를 훑지 않는다.
 * 칸에 담기는 작업과 순서는 getTaskEventsForDay와 같다.
 */
export function groupTaskEventsByDay(
  events: readonly TaskEvent[]
): Map<number, TaskEvent[]> {
  const days = new Map<number, TaskEvent[]>()
  for (const event of events) {
    for (
      let day = startOfDay(event.start);
      day < event.end;
      day = addDays(day, 1)
    ) {
      const list = days.get(day.getTime())
      if (list) list.push(event)
      else days.set(day.getTime(), [event])
    }
  }
  days.forEach((list, day) => days.set(day, sortTaskEvents(list)))
  return days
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
