"use client"

import { Badge } from "@/components/reui/badge"
import { ItemCard } from "@/components/item-card"
import { getTaskMeta } from "@/components/task-meta"
import {
  TASK_STATUS_COLOR_CLASS_NAME,
  TaskStatusCheckbox,
} from "@/components/task-status-checkbox"
import { useToday } from "@/hooks/use-today"
import { parseDateKey } from "@/lib/date-key"
import { PRIORITY_CARD_CLASS_NAME } from "@/lib/priority-tint"
import { countSubtasks } from "@/lib/subtasks"
import {
  TASK_STATUS_LABEL,
  type SubtaskItem,
  type TaskPriority,
  type TaskStatus,
} from "@/types/calendar"

interface TaskCardProps {
  title: string
  status: TaskStatus
  /** 넘길 때만 보인다. */
  projectName?: string
  /** yyyy-MM-dd. 넘길 때만 날짜를 보인다. */
  scheduledDate?: string | null
  dueDate?: string | null
  /** 마감일만 지났을 때 며칠 지났는지 함께 보인다('지난 일' 목록). */
  showLateDue?: boolean
  priority?: TaskPriority
  subtasks?: SubtaskItem[]
  onStatusChange: (nextStatus: TaskStatus) => void
  onClick: () => void
}

export function TaskCard({
  title,
  status,
  projectName,
  scheduledDate,
  dueDate,
  showLateDue = false,
  priority = "none",
  subtasks = [],
  onStatusChange,
  onClick,
}: TaskCardProps) {
  // 서버에서는 오늘을 모르므로 날짜 표시는 브라우저에서 나온다.
  const todayKey = useToday()
  const today = todayKey ? parseDateKey(todayKey) : null
  const meta = getTaskMeta({
    status,
    projectName,
    scheduledDate,
    dueDate,
    showLateDue,
    priority,
    subtaskCounts: countSubtasks(subtasks),
    today,
  })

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
        // 완료는 체크 표시와 취소선으로 충분하다.
        status === "todo" || status === "done" ? null : (
          <Badge
            variant="outline"
            className={TASK_STATUS_COLOR_CLASS_NAME[status]}
          >
            {TASK_STATUS_LABEL[status]}
          </Badge>
        )
      }
      onClick={onClick}
      className={
        PRIORITY_CARD_CLASS_NAME[status === "done" ? "none" : priority]
      }
    />
  )
}
