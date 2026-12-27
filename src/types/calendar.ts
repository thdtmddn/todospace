export type TaskStatus = "todo" | "in_progress" | "in_review" | "done"

export type TaskPriority = "none" | "low" | "medium" | "high"

export const MAX_SUBTASK_DEPTH = 5

export interface SubtaskItem {
  id: string
  title: string
  status: TaskStatus
  children: SubtaskItem[]
}

export interface CalendarTaskData {
  status: TaskStatus
  projectId?: string | null
  projectName?: string
  description?: string
  /** 날짜 없음. 이때 start/end는 자리만 채우며 달력에 그리지 않는다. */
  unscheduled?: boolean
  priority?: TaskPriority
  /** 마감일(yyyy-MM-dd). 달력 위치와는 무관하다. */
  dueDate?: string | null
  subtasks?: SubtaskItem[]
}

export interface TaskRecord {
  id: string
  title: string
  /** null이면 날짜 없음 */
  scheduledDate: string | null
  status: TaskStatus
  projectId: string | null
  projectName?: string
  description: string
  sortOrder: number
  priority: TaskPriority
  /** yyyy-MM-dd, null이면 마감일 없음 */
  dueDate: string | null
  createdAt: string
  completedAt: string | null
  subtasks: SubtaskItem[]
}

export const TASK_PRIORITY_OPTIONS: ReadonlyArray<{
  value: TaskPriority
  label: string
}> = [
  { value: "high", label: "높음" },
  { value: "medium", label: "보통" },
  { value: "low", label: "낮음" },
  { value: "none", label: "없음" },
]

export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: "높음",
  medium: "보통",
  low: "낮음",
  none: "없음",
}

export const TASK_STATUS_OPTIONS: ReadonlyArray<{
  value: TaskStatus
  label: string
}> = [
  { value: "todo", label: "미완료" },
  { value: "in_progress", label: "진행 중" },
  { value: "in_review", label: "검토 중" },
  { value: "done", label: "완료" },
]

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "미완료",
  in_progress: "진행 중",
  in_review: "검토 중",
  done: "완료",
}
