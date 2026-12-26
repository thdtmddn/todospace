import type { SupabaseClient } from "@supabase/supabase-js"
import { addDays, startOfDay } from "date-fns"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { formatDateKey, parseDateKey } from "@/lib/date-key"
import {
  MAX_SUBTASK_DEPTH,
  type CalendarTaskData,
  type SubtaskItem,
  type TaskRecord,
  type TaskStatus,
} from "@/types/calendar"
import type { Database, TablesInsert } from "@/types/database"

type DbClient = SupabaseClient<Database>
type SubtaskInsertRow = TablesInsert<"subtasks">

export const NEW_TASK_DRAFT_ID = "new-task-draft"

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function ensureUuid(id: string): string {
  return UUID_REGEX.test(id) ? id : crypto.randomUUID()
}

export function createDraftCalendarTask(
  date: Date,
  project?: { id: string; name: string }
): CalendarEvent<CalendarTaskData> {
  const start = startOfDay(date)

  return {
    id: NEW_TASK_DRAFT_ID,
    title: "",
    start,
    end: addDays(start, 1),
    allDay: true,
    color: "var(--color-blue-500)",
    data: {
      status: "todo",
      projectId: project?.id ?? null,
      projectName: project?.name,
      description: "",
      subtasks: [],
    },
  }
}

export function taskRecordToCalendarEvent(
  record: TaskRecord
): CalendarEvent<CalendarTaskData> {
  const start = record.scheduledDate
    ? parseDateKey(record.scheduledDate)
    : startOfDay(new Date())

  return {
    id: record.id,
    title: record.title,
    start,
    end: addDays(start, 1),
    allDay: true,
    color: "var(--color-blue-500)",
    data: {
      status: record.status,
      projectId: record.projectId,
      projectName: record.projectName,
      description: record.description,
      unscheduled: record.scheduledDate === null,
      subtasks: record.subtasks,
    },
  }
}

interface RawSubtaskRow {
  id: string
  task_id: string
  parent_id: string | null
  title: string
  status: TaskStatus
  depth: number
  sort_order: number
  created_at: string
}

function buildSubtaskTrees(
  rows: RawSubtaskRow[]
): Map<string, SubtaskItem[]> {
  const itemsById = new Map<string, SubtaskItem>()
  const rowsByTask = new Map<string, RawSubtaskRow[]>()

  for (const row of rows) {
    itemsById.set(row.id, {
      id: row.id,
      title: row.title,
      status: row.status,
      children: [],
    })

    const bucket = rowsByTask.get(row.task_id) ?? []
    bucket.push(row)
    rowsByTask.set(row.task_id, bucket)
  }

  const treesByTask = new Map<string, SubtaskItem[]>()

  for (const [taskId, taskRows] of rowsByTask.entries()) {
    const roots: SubtaskItem[] = []

    for (const row of taskRows) {
      const node = itemsById.get(row.id)
      if (!node) continue

      if (row.parent_id) {
        const parent = itemsById.get(row.parent_id)
        if (parent) {
          parent.children.push(node)
          continue
        }
      }

      roots.push(node)
    }

    treesByTask.set(taskId, roots)
  }

  return treesByTask
}

function flattenSubtasksForSync(
  taskId: string,
  items: SubtaskItem[],
  parentId: string | null = null,
  depth = 1
): SubtaskInsertRow[] {
  if (depth > MAX_SUBTASK_DEPTH) {
    return []
  }

  const rows: SubtaskInsertRow[] = []

  items.forEach((item, index) => {
    const id = ensureUuid(item.id)
    const trimmedTitle = item.title.trim() || "제목 없는 하위 작업"

    rows.push({
      id,
      task_id: taskId,
      parent_id: parentId,
      title: trimmedTitle,
      status: item.status,
      depth,
      sort_order: index,
    })

    if (item.children.length > 0 && depth < MAX_SUBTASK_DEPTH) {
      rows.push(
        ...flattenSubtasksForSync(taskId, item.children, id, depth + 1)
      )
    }
  })

  return rows
}

/** 작업 id별 하위 작업 트리. taskIds를 주지 않으면 전체를 읽는다. */
export async function fetchSubtaskTrees(
  supabase: DbClient,
  taskIds?: string[]
): Promise<Map<string, SubtaskItem[]>> {
  let query = supabase
    .from("subtasks")
    .select(
      "id, task_id, parent_id, title, status, depth, sort_order, created_at"
    )
    .order("depth", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })

  if (taskIds) {
    query = query.in("task_id", taskIds)
  }

  const { data, error } = await query
  if (error) {
    throw error
  }

  return buildSubtaskTrees(data ?? [])
}

export async function fetchTaskRecords(
  supabase: DbClient
): Promise<TaskRecord[]> {
  const [tasksResult, subtaskTrees] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        "id, title, description, status, scheduled_date, project_id, sort_order, projects(id, name)"
      )
      .order("scheduled_date", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    fetchSubtaskTrees(supabase),
  ])

  if (tasksResult.error) {
    throw tasksResult.error
  }

  return (tasksResult.data ?? []).map((row) => {
    const project = Array.isArray(row.projects)
      ? row.projects[0]
      : row.projects

    return {
      id: row.id,
      title: row.title,
      scheduledDate: row.scheduled_date,
      status: row.status,
      projectId: row.project_id,
      projectName: project?.name,
      description: row.description,
      sortOrder: row.sort_order,
      subtasks: subtaskTrees.get(row.id) ?? [],
    }
  })
}

export async function syncTaskSubtasks(
  supabase: DbClient,
  taskId: string,
  subtasks: SubtaskItem[]
): Promise<void> {
  const flattened = flattenSubtasksForSync(taskId, subtasks)

  if (flattened.length === 0) {
    const { error } = await supabase
      .from("subtasks")
      .delete()
      .eq("task_id", taskId)
    if (error) {
      throw error
    }
    return
  }

  const existingResult = await supabase
    .from("subtasks")
    .select("id")
    .eq("task_id", taskId)

  if (existingResult.error) {
    throw existingResult.error
  }

  const nextIds = new Set(flattened.map((row) => row.id))
  const idsToDelete = (existingResult.data ?? [])
    .map((row) => row.id)
    .filter((id) => !nextIds.has(id))

  if (idsToDelete.length > 0) {
    const { error } = await supabase
      .from("subtasks")
      .delete()
      .in("id", idsToDelete)
    if (error) {
      throw error
    }
  }

  for (let depth = 1; depth <= MAX_SUBTASK_DEPTH; depth++) {
    const rowsAtDepth = flattened.filter((row) => row.depth === depth)
    if (rowsAtDepth.length === 0) continue

    const { error } = await supabase
      .from("subtasks")
      .upsert(rowsAtDepth, { onConflict: "id" })
    if (error) {
      throw error
    }
  }
}

export interface SaveTaskInput {
  id: string
  title: string
  date: Date | null
  status: TaskStatus
  projectId: string | null
  description: string
  subtasks: SubtaskItem[]
}

export async function createTaskWithSubtasks(
  supabase: DbClient,
  input: SaveTaskInput
): Promise<void> {
  const { error } = await supabase.from("tasks").insert({
    id: input.id,
    title: input.title.trim() || "제목 없는 할 일",
    description: input.description,
    status: input.status,
    scheduled_date: input.date ? formatDateKey(input.date) : null,
    project_id: input.projectId,
    completed_at: input.status === "done" ? new Date().toISOString() : null,
  })

  if (error) {
    throw error
  }

  await syncTaskSubtasks(supabase, input.id, input.subtasks)
}

export async function updateTaskWithSubtasks(
  supabase: DbClient,
  input: SaveTaskInput
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({
      title: input.title.trim() || "제목 없는 할 일",
      description: input.description,
      status: input.status,
      scheduled_date: input.date ? formatDateKey(input.date) : null,
      project_id: input.projectId,
      completed_at: input.status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", input.id)

  if (error) {
    throw error
  }

  await syncTaskSubtasks(supabase, input.id, input.subtasks)
}

export async function updateTaskStatus(
  supabase: DbClient,
  taskId: string,
  status: TaskStatus
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)

  if (error) {
    throw error
  }
}

export async function updateTaskScheduledDate(
  supabase: DbClient,
  taskId: string,
  date: Date
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({
      scheduled_date: formatDateKey(date),
    })
    .eq("id", taskId)

  if (error) {
    throw error
  }
}

export async function updateSubtaskStatus(
  supabase: DbClient,
  subtaskId: string,
  status: TaskStatus
): Promise<void> {
  const { error } = await supabase
    .from("subtasks")
    .update({ status })
    .eq("id", subtaskId)

  if (error) {
    throw error
  }
}
