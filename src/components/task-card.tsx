"use client"

import { Badge } from "@/components/reui/badge"
import { ItemCard } from "@/components/item-card"
import {
  TASK_STATUS_COLOR_CLASS_NAME,
  TaskStatusCheckbox,
} from "@/components/task-status-checkbox"
import { countSubtasks } from "@/lib/subtasks"
import {
  TASK_STATUS_LABEL,
  type SubtaskItem,
  type TaskStatus,
} from "@/types/calendar"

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
        <Badge
          variant="outline"
          className={TASK_STATUS_COLOR_CLASS_NAME[status]}
        >
          {TASK_STATUS_LABEL[status]}
        </Badge>
      }
      onClick={onClick}
    />
  )
}
