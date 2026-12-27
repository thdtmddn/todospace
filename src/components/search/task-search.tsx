"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { SearchDialog } from "@/components/search/search-dialog"
import { TaskDetailDialog } from "@/components/task-detail-dialog"
import { useTaskActions } from "@/hooks/use-task-actions"
import { taskRecordToCalendarEvent } from "@/lib/calendar-tasks"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

interface TaskSearchProps {
  open: boolean
  /** 검색창이 펼쳐지기 시작할 자리 */
  origin: DOMRect | null
  onOpenChange: (open: boolean) => void
}

/** 검색창과, 고른 작업을 지금 화면에서 여는 상세창. */
export function TaskSearch({ open, origin, onOpenChange }: TaskSearchProps) {
  const router = useRouter()
  const { saveFromDialog } = useTaskActions()
  const [editing, setEditing] = useState<{
    task: TaskRecord
    projects: ProjectItem[]
  } | null>(null)

  return (
    <>
      <SearchDialog
        open={open}
        origin={origin}
        onOpenChange={onOpenChange}
        onSelectTask={(task, projects) => {
          onOpenChange(false)
          setEditing({ task, projects })
        }}
        onSelectProject={(project) => {
          onOpenChange(false)
          router.push(`/projects/${project.id}`)
        }}
      />
      <TaskDetailDialog
        task={editing ? taskRecordToCalendarEvent(editing.task) : null}
        projects={editing?.projects ?? []}
        open={editing !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditing(null)
        }}
        onSave={saveFromDialog}
      />
    </>
  )
}
