export interface ProjectItem {
  id: string
  name: string
  description: string
  color: string
  icon: string | null
  sortOrder: number
  isArchived: boolean
}

export interface ProjectProgressSummary extends ProjectItem {
  progress: number
  /** 아래 두 값은 최하위 항목(countTaskLeaves) 기준이다. */
  completedTasks: number
  totalTasks: number
}
