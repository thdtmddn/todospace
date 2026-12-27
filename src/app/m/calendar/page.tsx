import { Suspense } from "react"

import {
  CalendarView,
  CalendarViewSkeleton,
} from "@/components/mobile/calendar-view"
import { MobileHeader } from "@/components/mobile/mobile-header"
import { fetchTaskRecords } from "@/lib/calendar-tasks"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

async function CalendarSection() {
  const supabase = await createClient()
  const [initialTasks, initialProjects] = await Promise.all([
    fetchTaskRecords(supabase),
    fetchProjects(supabase),
  ])

  return (
    <CalendarView
      initialTasks={initialTasks}
      initialProjects={initialProjects}
    />
  )
}

export default function MobileCalendarPage() {
  return (
    <>
      <MobileHeader title="캘린더" />
      <Suspense fallback={<CalendarViewSkeleton />}>
        <CalendarSection />
      </Suspense>
    </>
  )
}
