"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import {
  TaskDetailDialog,
  type TaskDetailSavePayload,
} from "@/components/task-detail-dialog"
import { createTaskWithSubtasks } from "@/lib/calendar-tasks"
import { createClient } from "@/lib/supabase/client"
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
  const router = useRouter()

  const handleSave = async (payload: TaskDetailSavePayload) => {
    const hasContent =
      payload.title.trim() !== "" ||
      payload.description.trim() !== "" ||
      payload.subtasks.length > 0
    if (!hasContent) return

    try {
      await createTaskWithSubtasks(createClient(), {
        ...payload,
        id: crypto.randomUUID(),
      })
      toast.success("새 작업을 추가했습니다", {
        description: payload.title.trim() || "제목 없는 할 일",
      })
      router.refresh()
    } catch {
      toast.error("새 작업 저장에 실패했습니다")
    }
  }

  return (
    <TaskDetailDialog
      task={draft}
      projects={projects}
      open={draft !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      onSave={handleSave}
    />
  )
}
