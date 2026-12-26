"use client"

import { useOptimistic, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { TaskCard } from "@/components/task-card"
import {
  TaskDetailDialog,
  type TaskDetailSavePayload,
} from "@/components/task-detail-dialog"
import {
  taskRecordToCalendarEvent,
  updateSubtaskStatus,
  updateTaskStatus,
  updateTaskWithSubtasks,
} from "@/lib/calendar-tasks"
import type { ProjectTaskItem } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"
import type { SubtaskItem, TaskStatus } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

interface StatusChange {
  kind: "task" | "subtask"
  id: string
  status: TaskStatus
}

function applyToSubtasks(
  items: SubtaskItem[],
  change: StatusChange
): SubtaskItem[] {
  return items.map((item) => ({
    ...item,
    status: item.id === change.id ? change.status : item.status,
    children: applyToSubtasks(item.children, change),
  }))
}

function applyChange(
  tasks: ProjectTaskItem[],
  change: StatusChange
): ProjectTaskItem[] {
  return tasks.map((task) =>
    change.kind === "task"
      ? task.id === change.id
        ? { ...task, status: change.status }
        : task
      : { ...task, subtasks: applyToSubtasks(task.subtasks, change) }
  )
}

/**
 * 하위 작업 카드 묶음. 카드 밖 왼쪽의 세로줄이 상위 작업과의 관계를 나타낸다.
 * 줄은 맨 아래 카드 높이의 75% 지점(바닥에서 16px 위)에서 끝난다.
 */
function SubtaskList({
  items,
  projectName,
  onStatusChange,
  onOpen,
}: {
  items: SubtaskItem[]
  projectName: string
  onStatusChange: (change: StatusChange) => void
  onOpen: () => void
}) {
  if (items.length === 0) return null

  return (
    <ul className="relative ml-2 flex flex-col gap-2 pl-4.5 before:absolute before:top-0 before:bottom-4 before:left-0 before:w-0.5 before:rounded-full before:bg-muted-foreground/40">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-2">
          <TaskCard
            title={item.title}
            status={item.status}
            projectName={projectName}
            subtasks={item.children}
            onStatusChange={(status) =>
              onStatusChange({ kind: "subtask", id: item.id, status })
            }
            onClick={onOpen}
          />
          <SubtaskList
            items={item.children}
            projectName={projectName}
            onStatusChange={onStatusChange}
            onOpen={onOpen}
          />
        </li>
      ))}
    </ul>
  )
}

interface ProjectTaskListProps {
  project: ProjectItem
  projects: ProjectItem[]
  tasks: ProjectTaskItem[]
}

export function ProjectTaskList({
  project,
  projects,
  tasks,
}: ProjectTaskListProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [optimisticTasks, addOptimisticChange] = useOptimistic(
    tasks,
    applyChange
  )
  const editingTask = optimisticTasks.find((task) => task.id === editingTaskId)

  const handleStatusChange = (change: StatusChange) => {
    startTransition(async () => {
      addOptimisticChange(change)
      const update =
        change.kind === "task" ? updateTaskStatus : updateSubtaskStatus
      try {
        await update(createClient(), change.id, change.status)
        router.refresh()
      } catch {
        toast.error("상태 변경에 실패했습니다")
      }
    })
  }

  const handleSave = async (payload: TaskDetailSavePayload) => {
    try {
      await updateTaskWithSubtasks(createClient(), payload)
      toast.success("할 일 설정을 저장했습니다")
      router.refresh()
    } catch {
      toast.error("할 일 저장에 실패했습니다")
    }
  }

  return (
    <>
      <ul className="flex flex-col gap-4 pr-3 pb-4">
        {optimisticTasks.map((task) => (
          <li key={task.id} className="flex flex-col gap-2">
            <TaskCard
              title={task.title}
              status={task.status}
              projectName={project.name}
              subtasks={task.subtasks}
              onStatusChange={(status) =>
                handleStatusChange({ kind: "task", id: task.id, status })
              }
              onClick={() => setEditingTaskId(task.id)}
            />
            <SubtaskList
              items={task.subtasks}
              projectName={project.name}
              onStatusChange={handleStatusChange}
              onOpen={() => setEditingTaskId(task.id)}
            />
          </li>
        ))}
      </ul>

      <TaskDetailDialog
        task={
          editingTask
            ? taskRecordToCalendarEvent({
                ...editingTask,
                projectId: project.id,
                projectName: project.name,
                sortOrder: 0,
              })
            : null
        }
        projects={projects}
        open={editingTask !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditingTaskId(null)
        }}
        onSave={handleSave}
      />
    </>
  )
}
