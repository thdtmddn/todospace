export type TaskStatus = "todo" | "in_progress" | "in_review" | "done"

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
  subtasks?: SubtaskItem[]
}

export interface TaskRecord {
  id: string
  title: string
  scheduledDate: string
  status: TaskStatus
  projectId: string | null
  projectName?: string
  description: string
  sortOrder: number
  subtasks: SubtaskItem[]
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
