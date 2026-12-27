"use client"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskDetailDialog } from "@/components/task-detail-dialog"
import { useTaskActions } from "@/hooks/use-task-actions"
import type { CalendarTaskData } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

interface NewTaskDialogProps {
  /** 작성 중인 새 작업. null이면 팝업이 닫힌다. */
  draft: CalendarEvent<CalendarTaskData> | null
  projects: ProjectItem[]
  onClose: () => void
}

/** 캘린더 밖의 화면에서 새 작업을 만드는 상세설정 팝업. */
export function NewTaskDialog({
  draft,
  projects,
  onClose,
}: NewTaskDialogProps) {
  const { createFromDialog } = useTaskActions()

  return (
    <TaskDetailDialog
      task={draft}
      projects={projects}
      open={draft !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      onSave={createFromDialog}
    />
  )
}
