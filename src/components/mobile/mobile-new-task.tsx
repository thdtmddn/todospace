"use client"

import { useState } from "react"

import { useMobileShell } from "@/components/mobile/mobile-shell"
import { TaskDetailSheet } from "@/components/mobile/task-detail-sheet"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { useAppPathname } from "@/hooks/use-app-pathname"
import { useTaskActions } from "@/hooks/use-task-actions"
import { createDraftCalendarTask } from "@/lib/calendar-tasks"
import type { CalendarTaskData } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

/** 캘린더 밖에서 하단 탭의 '새 작업'으로 여는 상세창. */
export function MobileNewTask({ projects }: { projects: ProjectItem[] }) {
  const { newTaskOpen, setNewTaskOpen } = useMobileShell()
  const { createFromDialog } = useTaskActions()
  const pathname = useAppPathname()
  const [draft, setDraft] = useState<CalendarEvent<CalendarTaskData> | null>(
    null
  )
  // 열 때마다 새 작업을 만든다. 처음 값이 false라서, 열어 둔 채 마운트돼도 만든다.
  const [wasOpen, setWasOpen] = useState(false)
  if (wasOpen !== newTaskOpen) {
    setWasOpen(newTaskOpen)
    if (newTaskOpen) {
      // 프로젝트 화면에서 만들면 그 프로젝트에 넣는다.
      const currentProject = projects.find(
        (project) => pathname === `/projects/${project.id}`
      )
      setDraft(createDraftCalendarTask(new Date(), currentProject))
    }
  }

  return (
    <TaskDetailSheet
      task={draft}
      projects={projects}
      open={newTaskOpen}
      onOpenChange={setNewTaskOpen}
      onSave={createFromDialog}
    />
  )
}
