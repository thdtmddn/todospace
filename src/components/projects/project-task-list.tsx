"use client"

import { TaskList, TaskListProvider } from "@/components/tasks/task-list"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

export function ProjectTaskList({
  projects,
  tasks,
}: {
  projects: ProjectItem[]
  tasks: TaskRecord[]
}) {
  return (
    <TaskListProvider tasks={tasks} projects={projects}>
      <TaskList showDate className="pr-3 pb-4" />
    </TaskListProvider>
  )
}
