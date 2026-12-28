import { CalendarPanel } from "@/components/calendar/calendar-panel"
import { fetchTaskRecords } from "@/lib/calendar-tasks"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

export async function CalendarPanelServer() {
  const supabase = await createClient()
  const [tasks, projects] = await Promise.all([
    fetchTaskRecords(supabase),
    fetchProjects(supabase),
  ])

  return <CalendarPanel initialTasks={tasks} initialProjects={projects} />
}
