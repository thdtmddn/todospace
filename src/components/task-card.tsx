"use client"

import { Fragment, type ReactNode } from "react"
import { differenceInCalendarDays, format, isSameYear } from "date-fns"
import { cn } from "cn"

import { Badge } from "@/components/reui/badge"
import { ItemCard } from "@/components/item-card"
import { PriorityFlag } from "@/components/priority-flag"
import {
  TASK_STATUS_COLOR_CLASS_NAME,
  TaskStatusCheckbox,
} from "@/components/task-status-checkbox"
import { useToday } from "@/hooks/use-today"
import { parseDateKey } from "@/lib/date-key"
import { PRIORITY_CARD_CLASS_NAME } from "@/lib/priority-tint"
import { countSubtasks } from "@/lib/subtasks"
import { isOverdue } from "@/lib/task-lists"
import {
  TASK_PRIORITY_LABEL,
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

/** "오늘", "내일", "12월 30일", 지났으면 "12월 24일 · 3일 지남" */
function formatScheduledDate(date: Date, today: Date, overdue: boolean) {
  const diff = differenceInCalendarDays(date, today)
  if (diff === 0) return "오늘"
  if (diff === 1) return "내일"

  const label = format(
    date,
    isSameYear(date, today) ? "M월 d일" : "yyyy년 M월 d일"
  )
  return overdue ? `${label} · ${-diff}일 지남` : label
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
  const counts = countSubtasks(subtasks)
  const meta: { key: string; node: ReactNode }[] = []

  if (projectName) {
    meta.push({ key: "project", node: projectName })
  }
  if (scheduledDate && today) {
    const overdue = isOverdue(scheduledDate, status, today)
    meta.push({
      key: "date",
      node: (
        <span className={cn(overdue && "text-destructive")}>
          {formatScheduledDate(parseDateKey(scheduledDate), today, overdue)}
        </span>
      ),
    })
  }
  if (dueDate) {
    // 예정일도 지났으면 예정일 쪽에 이미 적힌다.
    const lateDays =
      showLateDue &&
      today &&
      isOverdue(dueDate, status, today) &&
      !isOverdue(scheduledDate, status, today)
        ? differenceInCalendarDays(today, parseDateKey(dueDate))
        : 0
    meta.push({
      key: "due",
      node: (
        <span
          className={cn(
            today && isOverdue(dueDate, status, today) && "text-destructive"
          )}
        >
          마감 {format(parseDateKey(dueDate), "M/d")}
          {lateDays > 0 ? ` · ${lateDays}일 지남` : null}
        </span>
      ),
    })
  }
  if (priority !== "none") {
    meta.push({
      key: "priority",
      node: (
        <span className={cn(priority === "high" && "text-foreground")}>
          <span className="sr-only">우선순위 </span>
          <PriorityFlag
            priority={priority}
            className="mr-0.5 inline size-3 align-[-1.5px]"
          />
          {TASK_PRIORITY_LABEL[priority]}
        </span>
      ),
    })
  }
  if (counts.total > 0) {
    meta.push({
      key: "subtasks",
      node: `하위 작업 ${counts.completed}/${counts.total}`,
    })
  }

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
      meta={
        meta.length > 0
          ? meta.map((item, index) => (
              <Fragment key={item.key}>
                {index > 0 ? " · " : null}
                {item.node}
              </Fragment>
            ))
          : null
      }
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
