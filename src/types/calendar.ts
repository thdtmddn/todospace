export type TaskStatus = "todo" | "in_progress" | "in_review" | "done"

export interface CalendarTaskData {
  status: TaskStatus
  projectName?: string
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
