"use client"

import { useOptimistic, useTransition } from "react"
import { useRouter } from "next/navigation"
import { cn } from "cn"
import { toast } from "sonner"

import { Badge } from "@/components/reui/badge"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { Card, CardContent } from "@/components/ui/card"
import { updateSubtaskStatus, updateTaskStatus } from "@/lib/calendar-tasks"
import type { ProjectTaskItem } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"
import {
  TASK_STATUS_LABEL,
  type SubtaskItem,
  type TaskStatus,
} from "@/types/calendar"

const STATUS_BADGE_VARIANT: Record<
  TaskStatus,
  "outline" | "info-light" | "warning-light" | "success-light"
> = {
  todo: "outline",
  in_progress: "info-light",
  in_review: "warning-light",
  done: "success-light",
}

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

function TaskCard({
  title,
  date,
  status,
  onStatusChange,
}: {
  title: string
  date?: string
  status: TaskStatus
  onStatusChange: (nextStatus: TaskStatus) => void
}) {
  return (
    <Card size="sm" className="border border-border ring-0">
      <CardContent className="flex items-center gap-3">
        <TaskStatusCheckbox
          status={status}
          taskTitle={title}
          onStatusChange={onStatusChange}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn(
              "truncate text-sm font-medium",
              status === "done"
                ? "text-muted-foreground line-through"
                : "text-foreground"
            )}
          >
            {title}
          </span>
          {date ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {date}
            </span>
          ) : null}
        </div>
        <Badge variant={STATUS_BADGE_VARIANT[status]}>
          {TASK_STATUS_LABEL[status]}
        </Badge>
      </CardContent>
    </Card>
  )
}

/** 하위 작업 카드 묶음. 카드 밖 왼쪽의 세로줄이 상위 작업과의 관계를 나타낸다. */
function SubtaskList({
  items,
  onStatusChange,
}: {
  items: SubtaskItem[]
  onStatusChange: (change: StatusChange) => void
}) {
  if (items.length === 0) return null

  return (
    <ul className="ml-2 flex flex-col gap-2 border-l-2 border-foreground pl-4">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-2">
          <TaskCard
            title={item.title}
            status={item.status}
            onStatusChange={(status) =>
              onStatusChange({ kind: "subtask", id: item.id, status })
            }
          />
          <SubtaskList items={item.children} onStatusChange={onStatusChange} />
        </li>
      ))}
    </ul>
  )
}

export function ProjectTaskList({ tasks }: { tasks: ProjectTaskItem[] }) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [optimisticTasks, addOptimisticChange] = useOptimistic(
    tasks,
    applyChange
  )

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

  return (
    <ul className="flex flex-col gap-4 pr-3 pb-4">
      {optimisticTasks.map((task) => (
        <li key={task.id} className="flex flex-col gap-2">
          <TaskCard
            title={task.title}
            date={task.scheduledDate}
            status={task.status}
            onStatusChange={(status) =>
              handleStatusChange({ kind: "task", id: task.id, status })
            }
          />
          <SubtaskList
            items={task.subtasks}
            onStatusChange={handleStatusChange}
          />
        </li>
      ))}
    </ul>
  )
}
