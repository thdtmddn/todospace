"use client"

import { cn } from "cn"

import { SwipeRow } from "@/components/mobile/swipe-row"
import { Badge } from "@/components/reui/badge"
import { getTaskMeta } from "@/components/task-meta"
import {
  TASK_STATUS_COLOR_CLASS_NAME,
  TaskStatusCheckbox,
} from "@/components/task-status-checkbox"
import { useToday } from "@/hooks/use-today"
import { parseDateKey } from "@/lib/date-key"
import type { SubtaskCounts } from "@/lib/subtasks"
import {
  TASK_STATUS_LABEL,
  type TaskPriority,
  type TaskStatus,
} from "@/types/calendar"

/** 하위 작업 한 단계의 들여쓰기(px) */
const INDENT = 16
/** 줄의 왼쪽 여백(px). px-4와 같다. */
const GUTTER = 16

/** 왼쪽 색 막대와 옅은 배경 */
const PRIORITY_ROW_CLASS_NAME: Record<
  TaskPriority,
  { bar: string; tint: string } | null
> = {
  high: { bar: "bg-destructive/30", tint: "bg-destructive/4" },
  medium: { bar: "bg-warning/30", tint: "bg-warning/4" },
  low: { bar: "bg-blue-500/30", tint: "bg-blue-500/4" },
  none: null,
}

export function TaskRow({
  title,
  status,
  depth = 0,
  projectName,
  scheduledDate,
  dueDate,
  showLateDue = false,
  priority = "none",
  subtaskCounts,
  onStatusChange,
  onOpen,
  onMenu,
  onComplete,
}: {
  title: string
  status: TaskStatus
  /** 0은 작업, 1부터 하위 작업 */
  depth?: number
  /** 넘길 때만 보인다. */
  projectName?: string
  /** yyyy-MM-dd. 넘길 때만 날짜를 보인다. */
  scheduledDate?: string | null
  dueDate?: string | null
  showLateDue?: boolean
  priority?: TaskPriority
  subtaskCounts?: SubtaskCounts
  onStatusChange: (nextStatus: TaskStatus) => void
  onOpen: () => void
  onMenu: () => void
  onComplete: () => void
}) {
  // 서버에서는 오늘을 모르므로 날짜 표시는 브라우저에서 나온다.
  const todayKey = useToday()
  const meta = getTaskMeta({
    status,
    projectName,
    scheduledDate,
    dueDate,
    showLateDue,
    priority,
    // 하위 작업 줄은 한 줄이라 개수를 오른쪽 끝에 적는다.
    subtaskCounts: depth > 0 ? undefined : subtaskCounts,
    today: todayKey ? parseDateKey(todayKey) : null,
  })
  const done = status === "done"
  const tone = PRIORITY_ROW_CLASS_NAME[done ? "none" : priority]

  return (
    <SwipeRow
      done={done}
      onOpen={onOpen}
      onMenu={onMenu}
      onComplete={onComplete}
      className="border-b border-border/60"
    >
      <div
        className={cn(
          "flex items-center gap-3 py-1.5 pr-4",
          depth > 0 ? "min-h-10" : meta ? "min-h-12" : "min-h-11",
          tone?.tint
        )}
        style={{ paddingLeft: GUTTER + depth * INDENT }}
      >
        {tone ? (
          <span
            aria-hidden="true"
            className={cn("absolute inset-y-0 left-0 w-[3px]", tone.bar)}
          />
        ) : null}
        {/* 상위 작업과의 관계를 나타내는 세로줄. 상위 체크박스 아래에 놓인다. */}
        {Array.from({ length: depth }, (_, level) => (
          <span
            key={level}
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-muted-foreground/35"
            style={{ left: GUTTER + level * INDENT + 9 }}
          />
        ))}
        <span data-row-control className="flex shrink-0">
          <TaskStatusCheckbox
            status={status}
            taskTitle={title}
            touch
            onStatusChange={onStatusChange}
          />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            className={cn(
              "truncate leading-5",
              depth > 0 ? "text-sm" : "text-[15px]",
              done && "text-muted-foreground line-through"
            )}
          >
            {title}
          </span>
          {meta ? (
            <span className="truncate text-xs leading-4 text-muted-foreground">
              {meta}
            </span>
          ) : null}
        </span>
        {depth > 0 && subtaskCounts && subtaskCounts.total > 0 ? (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            <span className="sr-only">하위 작업 </span>
            {subtaskCounts.completed}/{subtaskCounts.total}
          </span>
        ) : null}
        {/* 완료는 체크 표시와 취소선으로 충분하다. */}
        {status === "todo" || done ? null : (
          <Badge
            variant="outline"
            className={TASK_STATUS_COLOR_CLASS_NAME[status]}
          >
            {TASK_STATUS_LABEL[status]}
          </Badge>
        )}
      </div>
    </SwipeRow>
  )
}
