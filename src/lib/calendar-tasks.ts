import type { SupabaseClient } from "@supabase/supabase-js"
import { addDays, startOfDay } from "date-fns"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { formatDateKey, parseDateKey } from "@/lib/date-key"
import type { StatusRowChange } from "@/lib/subtasks"
import {
  MAX_SUBTASK_DEPTH,
  type CalendarTaskData,
  type SubtaskItem,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
} from "@/types/calendar"
import type { Database, Tables, TablesInsert } from "@/types/database"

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
      priority: "none",
      dueDate: null,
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
      priority: record.priority,
      dueDate: record.dueDate,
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

const TASK_RECORD_COLUMNS =
  "id, title, description, status, priority, scheduled_date, due_date, project_id, sort_order, created_at, completed_at, projects(id, name)"

type TaskRecordRow = Omit<Tables<"tasks">, "updated_at" | "user_id"> & {
  projects: { name: string } | { name: string }[] | null
}

function mapTaskRow(
  row: TaskRecordRow,
  subtasks: SubtaskItem[]
): TaskRecord {
  const project = Array.isArray(row.projects) ? row.projects[0] : row.projects

  return {
    id: row.id,
    title: row.title,
    scheduledDate: row.scheduled_date,
    status: row.status,
    projectId: row.project_id,
    projectName: project?.name,
    description: row.description,
    sortOrder: row.sort_order,
    priority: row.priority,
    dueDate: row.due_date,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    subtasks,
  }
}

/** projectId를 주면 그 프로젝트의 작업만 읽는다. */
export async function fetchTaskRecords(
  supabase: DbClient,
  projectId?: string
): Promise<TaskRecord[]> {
  let query = supabase
    .from("tasks")
    .select(TASK_RECORD_COLUMNS)
    .order("scheduled_date", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })

  if (projectId) {
    query = query.eq("project_id", projectId)
  }

  const [tasksResult, subtaskTrees] = await Promise.all([
    query,
    fetchSubtaskTrees(supabase),
  ])

  if (tasksResult.error) {
    throw tasksResult.error
  }

  return (tasksResult.data ?? []).map((row) =>
    mapTaskRow(row, subtaskTrees.get(row.id) ?? [])
  )
}

/** 작업을 하위 작업까지 지우고, 되돌리기에 쓸 지우기 직전 기록을 돌려준다. */
export async function deleteTask(
  supabase: DbClient,
  taskId: string
): Promise<TaskRecord> {
  const [taskResult, subtaskTrees] = await Promise.all([
    supabase
      .from("tasks")
      .select(TASK_RECORD_COLUMNS)
      .eq("id", taskId)
      .single(),
    fetchSubtaskTrees(supabase, [taskId]),
  ])

  if (taskResult.error) {
    throw taskResult.error
  }

  const record = mapTaskRow(taskResult.data, subtaskTrees.get(taskId) ?? [])

  const { error } = await supabase.from("tasks").delete().eq("id", taskId)
  if (error) {
    throw error
  }

  return record
}

export async function restoreTask(
  supabase: DbClient,
  record: TaskRecord
): Promise<void> {
  const { error } = await supabase.from("tasks").insert({
    id: record.id,
    title: record.title,
    description: record.description,
    status: record.status,
    priority: record.priority,
    scheduled_date: record.scheduledDate,
    due_date: record.dueDate,
    project_id: record.projectId,
    sort_order: record.sortOrder,
    created_at: record.createdAt,
    completed_at: record.completedAt,
  })

  if (error) {
    throw error
  }

  await syncTaskSubtasks(supabase, record.id, record.subtasks)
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
  /** 생략하면 저장된 값을 바꾸지 않는다. */
  priority?: TaskPriority
  /** yyyy-MM-dd. 생략하면 그대로, null이면 지운다. */
  dueDate?: string | null
}

export async function createTaskWithSubtasks(
  supabase: DbClient,
  input: SaveTaskInput
): Promise<void> {
  // 하위 작업 저장만 실패해 다시 시도해도 되도록 upsert한다.
  const { error } = await supabase.from("tasks").upsert({
    id: input.id,
    title: input.title.trim() || "제목 없는 할 일",
    description: input.description,
    status: input.status,
    scheduled_date: input.date ? formatDateKey(input.date) : null,
    project_id: input.projectId,
    priority: input.priority,
    due_date: input.dueDate,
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
      priority: input.priority,
      due_date: input.dueDate,
      // 완료 상태로 다시 저장할 때는 기존 완료 시각을 남긴다.
      completed_at: input.status === "done" ? undefined : null,
    })
    .eq("id", input.id)

  if (error) {
    throw error
  }

  if (input.status === "done") {
    await stampCompletedAt(supabase, [input.id])
  }

  await syncTaskSubtasks(supabase, input.id, input.subtasks)
}

/** 하위 작업과 그 아래를 지우고, 되돌리기에 쓸 행을 위에서부터 돌려준다. */
export async function deleteSubtask(
  supabase: DbClient,
  taskId: string,
  subtaskId: string
): Promise<Tables<"subtasks">[]> {
  const { data, error } = await supabase
    .from("subtasks")
    .select("*")
    .eq("task_id", taskId)
    .order("depth", { ascending: true })

  if (error) {
    throw error
  }

  const ids = new Set([subtaskId])
  const rows = (data ?? []).filter((row) => {
    if (row.parent_id && ids.has(row.parent_id)) ids.add(row.id)
    return ids.has(row.id)
  })

  const deleted = await supabase.from("subtasks").delete().eq("id", subtaskId)
  if (deleted.error) {
    throw deleted.error
  }

  return rows
}

export async function restoreSubtasks(
  supabase: DbClient,
  rows: Tables<"subtasks">[]
): Promise<void> {
  if (rows.length === 0) return

  // 한 번의 insert라 부모·자식 참조 검사는 문장이 끝날 때 이루어진다.
  const { error } = await supabase.from("subtasks").insert(rows)
  if (error) {
    throw error
  }
}

/** 완료 시각이 비어 있는 작업에만 지금 시각을 남긴다. */
async function stampCompletedAt(
  supabase: DbClient,
  taskIds: string[]
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({ completed_at: new Date().toISOString() })
    .in("id", taskIds)
    .is("completed_at", null)

  if (error) {
    throw error
  }
}

/** applyStatusChange의 changes를 저장한다. 표와 상태별로 한 번씩 요청한다. */
export async function saveStatusChanges(
  supabase: DbClient,
  changes: StatusRowChange[]
): Promise<void> {
  const groups = new Map<string, StatusRowChange[]>()
  for (const change of changes) {
    const key = `${change.kind}:${change.status}`
    groups.set(key, [...(groups.get(key) ?? []), change])
  }

  await Promise.all(
    [...groups.values()].map(async (group) => {
      const { kind, status } = group[0]
      const ids = group.map((change) => change.id)

      const { error } =
        kind === "subtask"
          ? await supabase.from("subtasks").update({ status }).in("id", ids)
          : await supabase
              .from("tasks")
              .update({
                status,
                completed_at: status === "done" ? undefined : null,
              })
              .in("id", ids)

      if (error) {
        throw error
      }

      if (kind === "task" && status === "done") {
        await stampCompletedAt(supabase, ids)
      }
    })
  )
}

export async function updateTaskScheduledDate(
  supabase: DbClient,
  taskId: string,
  date: Date | null
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .update({
      scheduled_date: date ? formatDateKey(date) : null,
    })
    .eq("id", taskId)

  if (error) {
    throw error
  }
}
