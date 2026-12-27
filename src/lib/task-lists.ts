import { addDays } from "date-fns"

import { formatDateKey } from "@/lib/date-key"
import type { TaskPriority, TaskRecord, TaskStatus } from "@/types/calendar"

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
  none: 3,
}

export interface SortFields {
  status: TaskStatus
  priority?: TaskPriority
}

/** 날짜(예정일 또는 마감일)가 오늘보다 앞이고 완료하지 않음. */
export function isOverdue(
  date: Date | string | null | undefined,
  status: TaskStatus,
  today: Date
): boolean {
  if (!date || status === "done") return false
  const key = typeof date === "string" ? date : formatDateKey(date)
  return key < formatDateKey(today)
}

export interface TaskDates {
  status: TaskStatus
  scheduledDate: string | null
  dueDate?: string | null
}

/** 지난 일: 끝내지 않았고 예정일이나 마감일이 지났다. */
export function isTaskOverdue(task: TaskDates, today: Date): boolean {
  return (
    isOverdue(task.scheduledDate, task.status, today) ||
    isOverdue(task.dueDate, task.status, today)
  )
}

export function compareTasks(a: SortFields, b: SortFields): number {
  return (
    Number(a.status === "done") - Number(b.status === "done") ||
    PRIORITY_RANK[a.priority ?? "none"] - PRIORITY_RANK[b.priority ?? "none"]
  )
}

/**
 * 미완료 먼저, 그다음 우선순위, 나머지는 기존 순서. 새 배열을 돌려준다.
 * 캘린더 이벤트처럼 필드가 안쪽에 있으면 getFields를 넘긴다.
 */
export function sortTasks<T extends SortFields>(items: readonly T[]): T[]
export function sortTasks<T>(
  items: readonly T[],
  getFields: (item: T) => SortFields
): T[]
export function sortTasks<T>(
  items: readonly T[],
  getFields: (item: T) => SortFields = (item) => item as SortFields
): T[] {
  return [...items].sort((a, b) => compareTasks(getFields(a), getFields(b)))
}

export interface HomeTaskGroups {
  /** 예정일이나 마감일이 지난 미완료 */
  overdue: TaskRecord[]
  /** 예정일이나 마감일이 오늘 (완료 포함) */
  today: TaskRecord[]
  /** 내일부터 7일 안에 예정일이나 마감일이 있음. 가까운 날짜부터. */
  upcoming: TaskRecord[]
  /** 예정일이 없고 위에 들지 않음 (완료한 작업은 완료한 날에만) */
  undated: TaskRecord[]
}

/** completedAt(UTC)을 브라우저의 날짜로 바꿔 비교한다. */
function completedOn(task: TaskRecord, dateKey: string): boolean {
  return (
    task.completedAt !== null &&
    formatDateKey(new Date(task.completedAt)) === dateKey
  )
}

/** '다음 할 일'에 보여줄 날 수. */
const UPCOMING_DAYS = 7

/** 오늘 뒤의 예정일과 마감일 중 가까운 날. 없으면 null. */
function nextDate(task: TaskRecord, todayKey: string): string | null {
  return (
    [task.scheduledDate, task.dueDate]
      .filter((key): key is string => !!key && key > todayKey)
      .sort()[0] ?? null
  )
}

export function splitHomeTasks(
  records: readonly TaskRecord[],
  today: Date
): HomeTaskGroups {
  const todayKey = formatDateKey(today)
  const sorted = sortTasks(records)

  const lastUpcomingKey = formatDateKey(addDays(today, UPCOMING_DAYS))
  const groups: HomeTaskGroups = {
    overdue: [],
    today: [],
    upcoming: [],
    undated: [],
  }

  // 한 작업은 한 묶음에만 든다. 앞의 조건이 이긴다.
  for (const task of sorted) {
    if (isTaskOverdue(task, today)) {
      groups.overdue.push(task)
    } else if (
      task.scheduledDate === todayKey ||
      // 지난 날에 예정했던 완료한 작업은 오늘이 마감이어도 다시 올리지 않는다.
      (task.dueDate === todayKey &&
        (task.scheduledDate === null || task.scheduledDate > todayKey))
    ) {
      groups.today.push(task)
    } else if (task.status !== "done" || completedOn(task, todayKey)) {
      // 완료한 작업은 누른 자리에서 바로 사라지지 않게 그날까지만 남긴다.
      const next = nextDate(task, todayKey)
      if (next && next <= lastUpcomingKey) {
        groups.upcoming.push(task)
      } else if (task.scheduledDate === null) {
        groups.undated.push(task)
      }
    }
  }

  // 완료는 아래로, 나머지는 날짜순. 같은 날은 우선순위 순서가 남는다.
  groups.upcoming.sort(
    (a, b) =>
      Number(a.status === "done") - Number(b.status === "done") ||
      nextDate(a, todayKey)!.localeCompare(nextDate(b, todayKey)!)
  )

  return groups
}
