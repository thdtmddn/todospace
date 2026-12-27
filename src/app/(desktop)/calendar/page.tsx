import { Suspense } from "react"

import {
  CalendarSkeleton,
  TodoCalendar,
} from "@/components/calendar/todo-calendar"
import { fetchTaskRecords } from "@/lib/calendar-tasks"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

async function CalendarDataSection() {
  const supabase = await createClient()
  const [initialTasks, initialProjects] = await Promise.all([
    fetchTaskRecords(supabase),
    fetchProjects(supabase),
  ])

  return (
    <TodoCalendar
      initialTasks={initialTasks}
      initialProjects={initialProjects}
    />
  )
}

export default function CalendarPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Suspense fallback={<CalendarSkeleton />}>
        <CalendarDataSection />
      </Suspense>
    </div>
  )
}
