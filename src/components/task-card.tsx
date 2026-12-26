"use client"

import { Badge } from "@/components/reui/badge"
import { ItemCard } from "@/components/item-card"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { countSubtasks } from "@/lib/subtasks"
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

interface TaskCardProps {
  title: string
  status: TaskStatus
  projectName?: string
  subtasks?: SubtaskItem[]
  onStatusChange: (nextStatus: TaskStatus) => void
  onClick: () => void
}

export function TaskCard({
  title,
  status,
  projectName,
  subtasks = [],
  onStatusChange,
  onClick,
}: TaskCardProps) {
  const counts = countSubtasks(subtasks)
  const meta = [
    projectName,
    counts.total > 0
      ? `하위 작업 ${counts.completed}/${counts.total}`
      : undefined,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <ItemCard
      leading={
        <TaskStatusCheckbox
          status={status}
          taskTitle={title}
          onStatusChange={onStatusChange}
        />
      }
      title={title}
      meta={meta}
      done={status === "done"}
      trailing={
        <Badge variant={STATUS_BADGE_VARIANT[status]}>
          {TASK_STATUS_LABEL[status]}
        </Badge>
      }
      onClick={onClick}
    />
  )
}
