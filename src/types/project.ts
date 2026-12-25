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
  completedTasks: number
  totalTasks: number
}
