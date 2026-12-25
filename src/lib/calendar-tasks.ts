import { addDays, startOfDay } from "date-fns"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import type { CalendarTaskData } from "@/types/calendar"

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
