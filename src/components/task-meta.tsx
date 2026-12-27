import { Fragment, type ReactNode } from "react"
import { differenceInCalendarDays, format, isSameYear } from "date-fns"
import { cn } from "cn"

import { PriorityFlag } from "@/components/priority-flag"
import { parseDateKey } from "@/lib/date-key"
import type { SubtaskCounts } from "@/lib/subtasks"
import { isOverdue } from "@/lib/task-lists"
import {
  TASK_PRIORITY_LABEL,
  type TaskPriority,
  type TaskStatus,
} from "@/types/calendar"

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

/** 작업의 보조 정보 한 줄. PC 카드와 모바일 줄이 함께 쓴다. 없으면 null. */
export function getTaskMeta({
  status,
  projectName,
  scheduledDate,
  dueDate,
  showLateDue = false,
  priority = "none",
  subtaskCounts,
  today,
}: {
  status: TaskStatus
  projectName?: string
  /** yyyy-MM-dd */
  scheduledDate?: string | null
  dueDate?: string | null
  showLateDue?: boolean
  priority?: TaskPriority
  subtaskCounts?: SubtaskCounts
  /** 서버와 hydration 중에는 null */
  today: Date | null
}): ReactNode {
  const meta: { key: string; node: ReactNode }[] = []
  if (projectName) {
    meta.push({
      key: "project",
      // 휴대폰에서는 긴 이름이 날짜와 우선순위를 밀어내지 않게 줄인다.
      node: (
        <span className="mobile:inline-block mobile:max-w-28 mobile:truncate mobile:align-bottom">
          {projectName}
        </span>
      ),
    })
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
  if (subtaskCounts && subtaskCounts.total > 0) {
    meta.push({
      key: "subtasks",
      node: `하위 작업 ${subtaskCounts.completed}/${subtaskCounts.total}`,
    })
  }

  return meta.length > 0
    ? meta.map((item, index) => (
        <Fragment key={item.key}>
          {index > 0 ? " · " : null}
          {item.node}
        </Fragment>
      ))
    : null
}
