import { addDays, startOfDay } from "date-fns"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import type { CalendarTaskData } from "@/types/calendar"

export const NEW_TASK_DRAFT_ID = "new-task-draft"

export function createDraftCalendarTask(
  date: Date
): CalendarEvent<CalendarTaskData> {
  const start = startOfDay(date)

  return {
    id: NEW_TASK_DRAFT_ID,
    title: "",
    start,
    end: addDays(start, 1),
    allDay: true,
    color: "var(--color-blue-500)",
    data: {
      status: "todo",
      description: "",
      subtasks: [],
    },
  }
}

export function createInitialCalendarTasks(
  anchorDate: Date
): CalendarEvent<CalendarTaskData>[] {
  const today = startOfDay(anchorDate)

  return [
    {
      id: "example-task-1",
      title: "TodoSpace UI 디자인 마무리",
      start: today,
      end: addDays(today, 1),
      allDay: true,
      color: "var(--color-blue-500)",
      data: {
        status: "todo",
        projectName: "TodoSpace 웹 디자인",
        description: "",
        subtasks: [],
      },
    },
  ]
}
