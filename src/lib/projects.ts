import type { SupabaseClient } from "@supabase/supabase-js"

import { fetchSubtaskTrees } from "@/lib/calendar-tasks"
import type { SubtaskItem, TaskStatus } from "@/types/calendar"
import type { Database, Tables } from "@/types/database"
import type { ProjectItem, ProjectProgressSummary } from "@/types/project"

type DbClient = SupabaseClient<Database>
type ProjectRow = Tables<"projects">

export interface ProjectTaskItem {
  id: string
  title: string
  scheduledDate: string | null
  status: TaskStatus
  description: string
  subtasks: SubtaskItem[]
}

function mapProjectRow(row: ProjectRow): ProjectItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    icon: row.icon,
    sortOrder: row.sort_order,
    isArchived: row.is_archived,
  }
}

export async function fetchProjects(supabase: DbClient): Promise<ProjectItem[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("is_archived", false)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })

  if (error) {
    throw error
  }

  return (data ?? []).map(mapProjectRow)
}

export async function fetchProjectById(
  supabase: DbClient,
  projectId: string
): Promise<ProjectItem | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle()

  if (error) {
    if (error.code === "22P02") {
      return null
    }
    throw error
  }

  return data ? mapProjectRow(data) : null
}

export async function fetchProjectTasks(
  supabase: DbClient,
  projectId: string
): Promise<ProjectTaskItem[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, scheduled_date, status, description")
    .eq("project_id", projectId)
    .order("scheduled_date", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })

  if (error) {
    throw error
  }

  const rows = data ?? []
  const subtaskTrees = await fetchSubtaskTrees(
    supabase,
    rows.map((row) => row.id)
  )

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    scheduledDate: row.scheduled_date,
    status: row.status,
    description: row.description,
    subtasks: subtaskTrees.get(row.id) ?? [],
  }))
}

export async function fetchProjectSummaries(
  supabase: DbClient
): Promise<ProjectProgressSummary[]> {
  const [projects, tasksResult] = await Promise.all([
    fetchProjects(supabase),
    supabase
      .from("tasks")
      .select("project_id, status")
      .not("project_id", "is", null),
  ])

  if (tasksResult.error) {
    throw tasksResult.error
  }

  const countsByProject = new Map<
    string,
    { total: number; completed: number }
  >()

  for (const row of tasksResult.data ?? []) {
    if (!row.project_id) continue
    const current = countsByProject.get(row.project_id) ?? {
      total: 0,
      completed: 0,
    }
    current.total += 1
    if (row.status === "done") {
      current.completed += 1
    }
    countsByProject.set(row.project_id, current)
  }

  return projects.map((project) => {
    const counts = countsByProject.get(project.id) ?? {
      total: 0,
      completed: 0,
    }
    const progress =
      counts.total === 0
        ? 0
        : Math.round((counts.completed / counts.total) * 100)

    return {
      ...project,
      progress,
      completedTasks: counts.completed,
      totalTasks: counts.total,
    }
  })
}

export async function createProject(
  supabase: DbClient,
  input: { name: string; description?: string; color?: string }
): Promise<ProjectItem> {
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    throw new Error("프로젝트 이름을 입력해 주세요.")
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      name: trimmedName,
      description: input.description?.trim() ?? "",
      color: input.color ?? "blue",
    })
    .select("*")
    .single()

  if (error) {
    throw error
  }

  return mapProjectRow(data)
}

export async function updateProject(
  supabase: DbClient,
  projectId: string,
  patch: Partial<{
    name: string
    description: string
    color: string
    icon: string | null
    sortOrder: number
    isArchived: boolean
  }>
): Promise<ProjectItem> {
  const updatePayload: Database["public"]["Tables"]["projects"]["Update"] = {}

  if (patch.name !== undefined) {
    updatePayload.name = patch.name.trim()
  }
  if (patch.description !== undefined) {
    updatePayload.description = patch.description
  }
  if (patch.color !== undefined) {
    updatePayload.color = patch.color
  }
  if (patch.icon !== undefined) {
    updatePayload.icon = patch.icon
  }
  if (patch.sortOrder !== undefined) {
    updatePayload.sort_order = patch.sortOrder
  }
  if (patch.isArchived !== undefined) {
    updatePayload.is_archived = patch.isArchived
  }

  const { data, error } = await supabase
    .from("projects")
    .update(updatePayload)
    .eq("id", projectId)
    .select("*")
    .single()

  if (error) {
    throw error
  }

  return mapProjectRow(data)
}

export async function deleteProject(
  supabase: DbClient,
  projectId: string
): Promise<void> {
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)

  if (error) {
    throw error
  }
}
