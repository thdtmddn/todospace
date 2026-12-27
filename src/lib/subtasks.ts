import {
  MAX_SUBTASK_DEPTH,
  type SubtaskItem,
  type TaskStatus,
} from "@/types/calendar"

export interface SubtaskCounts {
  total: number
  completed: number
}

export function countSubtasks(items: SubtaskItem[]): SubtaskCounts {
  let total = 0
  let completed = 0

  for (const item of items) {
    total += 1
    if (item.status === "done") {
      completed += 1
    }
    if (item.children.length > 0) {
      const nested = countSubtasks(item.children)
      total += nested.total
      completed += nested.completed
    }
  }

  return { total, completed }
}

/** 진행률 단위(D11). 하위 작업이 없으면 작업 하나, 있으면 최하위 하위 작업들. */
export function countTaskLeaves(task: {
  status: TaskStatus
  subtasks: SubtaskItem[]
}): SubtaskCounts {
  if (task.subtasks.length === 0) {
    return { total: 1, completed: task.status === "done" ? 1 : 0 }
  }

  let total = 0
  let completed = 0
  for (const item of task.subtasks) {
    const counts = countTaskLeaves({
      status: item.status,
      subtasks: item.children,
    })
    total += counts.total
    completed += counts.completed
  }

  return { total, completed }
}

export interface TaskTree {
  id: string
  status: TaskStatus
  subtasks: SubtaskItem[]
}

export interface StatusRowChange {
  kind: "task" | "subtask"
  id: string
  status: TaskStatus
}

export interface TaskTreeResult {
  status: TaskStatus
  subtasks: SubtaskItem[]
  /** 입력에서 상태가 바뀐 행만 담긴다. */
  changes: StatusRowChange[]
}

function completeAll(
  items: SubtaskItem[],
  changes: StatusRowChange[]
): SubtaskItem[] {
  let changed = false
  const next = items.map((item) => {
    const children = completeAll(item.children, changes)
    if (item.status === "done" && children === item.children) return item

    changed = true
    if (item.status !== "done") {
      changes.push({ kind: "subtask", id: item.id, status: "done" })
    }
    return { ...item, status: "done" as const, children }
  })

  return changed ? next : items
}

/** 자식이 바뀐 상위 항목의 상태. 완료 쪽이면 모두 끝났을 때 완료, 아니면 완료를 푼다. */
function ancestorStatus(
  current: TaskStatus,
  children: SubtaskItem[],
  next: TaskStatus
): TaskStatus {
  if (next === "done") {
    return children.every((child) => child.status === "done") ? "done" : current
  }
  return current === "done" ? "in_progress" : current
}

/** 대상을 찾지 못했거나 바뀔 것이 없으면 null. */
function applyToItems(
  items: SubtaskItem[],
  targetId: string,
  status: TaskStatus,
  changes: StatusRowChange[]
): SubtaskItem[] | null {
  for (const [index, item] of items.entries()) {
    let nextItem: SubtaskItem

    if (item.id === targetId) {
      const children =
        status === "done"
          ? completeAll(item.children, changes)
          : item.children
      if (item.status === status && children === item.children) return null

      if (item.status !== status) {
        changes.push({ kind: "subtask", id: item.id, status })
      }
      nextItem = { ...item, status, children }
    } else {
      const children = applyToItems(item.children, targetId, status, changes)
      if (!children) continue

      const own = ancestorStatus(item.status, children, status)
      if (own !== item.status) {
        changes.push({ kind: "subtask", id: item.id, status: own })
      }
      nextItem = { ...item, status: own, children }
    }

    return items.map((current, i) => (i === index ? nextItem : current))
  }

  return null
}

/**
 * 상태 하나를 바꾸고 D12 규칙을 적용한다. targetId는 작업 또는 하위 작업 id.
 * 완료하면 아래가 모두 완료되고, 자식이 모두 끝난 상위도 완료된다.
 * 완료를 풀면 완료였던 상위는 '진행 중'이 된다.
 */
export function applyStatusChange(
  task: TaskTree,
  targetId: string,
  status: TaskStatus
): TaskTreeResult {
  const changes: StatusRowChange[] = []
  let nextStatus = task.status
  let subtasks = task.subtasks

  if (targetId === task.id) {
    nextStatus = status
    if (status === "done") {
      subtasks = completeAll(task.subtasks, changes)
    }
  } else {
    const applied = applyToItems(task.subtasks, targetId, status, changes)
    if (applied) {
      subtasks = applied
      nextStatus = ancestorStatus(task.status, applied, status)
    }
  }

  if (nextStatus !== task.status) {
    changes.push({ kind: "task", id: task.id, status: nextStatus })
  }

  return { status: nextStatus, subtasks, changes }
}

interface ReconciledNode {
  status: TaskStatus
  children: SubtaskItem[]
  /** 이번 정리에서 새로 완료가 됨 */
  promoted: boolean
}

function reconcileNode(
  before: { status: TaskStatus; children: SubtaskItem[] } | undefined,
  after: { status: TaskStatus; children: SubtaskItem[] },
  kind: StatusRowChange["kind"],
  id: string,
  changes: StatusRowChange[]
): ReconciledNode {
  const beforeById = new Map(before?.children.map((item) => [item.id, item]))
  let changed = false
  let childPromoted = false

  const children = after.children.map((item) => {
    const result = reconcileNode(
      beforeById.get(item.id),
      item,
      "subtask",
      item.id,
      changes
    )
    childPromoted ||= result.promoted
    if (result.status === item.status && result.children === item.children) {
      return item
    }
    changed = true
    return { ...item, status: result.status, children: result.children }
  })

  let status = after.status
  if (children.length > 0) {
    const hasNewUnfinished = children.some((child) => {
      const previous = beforeById.get(child.id)
      return child.status !== "done" && (!previous || previous.status === "done")
    })
    const remaining = new Set(children.map((child) => child.id))
    const removedUnfinished = (before?.children ?? []).some(
      (child) => child.status !== "done" && !remaining.has(child.id)
    )

    if (status === "done" && hasNewUnfinished) {
      status = "in_progress"
    } else if (
      status !== "done" &&
      status === before?.status &&
      (removedUnfinished || childPromoted) &&
      children.every((child) => child.status === "done")
    ) {
      status = "done"
    }
  }

  if (status !== after.status) {
    changes.push({ kind, id, status })
  }

  return {
    status,
    children: changed ? children : after.children,
    promoted: status === "done" && after.status !== "done",
  }
}

/**
 * 상세창 편집 결과를 D12 규칙에 맞춘다. 저장할 때 한 번, 편집 전 상태와
 * 빈 줄을 걸러낸(normalizeSubtasksForSave) 편집 후 상태를 넘긴다.
 * 상태 변경은 창 안에서 applyStatusChange로 먼저 반영되어 있어야 한다.
 * - 완료 항목 아래에 미완료가 새로 생기면 '진행 중'
 * - 마지막 미완료 하위 작업을 지워 남은 것이 모두 완료면 상위도 완료
 *   (하위가 하나도 남지 않으면 그대로 둔다)
 */
export function reconcileTaskTree(
  before: TaskTree,
  after: TaskTree
): TaskTreeResult {
  const changes: StatusRowChange[] = []
  const result = reconcileNode(
    { status: before.status, children: before.subtasks },
    { status: after.status, children: after.subtasks },
    "task",
    after.id,
    changes
  )

  return { status: result.status, subtasks: result.children, changes }
}

export function addRootSubtask(
  items: SubtaskItem[],
  newItem: SubtaskItem
): SubtaskItem[] {
  return [...items, newItem]
}

export function addChildSubtask(
  items: SubtaskItem[],
  parentId: string,
  newItem: SubtaskItem,
  currentDepth = 1
): SubtaskItem[] {
  if (currentDepth >= MAX_SUBTASK_DEPTH) {
    return items
  }

  return items.map((item) => {
    if (item.id === parentId) {
      return {
        ...item,
        children: [...item.children, newItem],
      }
    }
    if (item.children.length === 0) {
      return item
    }
    return {
      ...item,
      children: addChildSubtask(
        item.children,
        parentId,
        newItem,
        currentDepth + 1
      ),
    }
  })
}

export function updateSubtask(
  items: SubtaskItem[],
  targetId: string,
  patch: Partial<Pick<SubtaskItem, "title" | "status">>
): SubtaskItem[] {
  return items.map((item) => {
    if (item.id === targetId) {
      return { ...item, ...patch }
    }
    if (item.children.length === 0) {
      return item
    }
    return {
      ...item,
      children: updateSubtask(item.children, targetId, patch),
    }
  })
}

export function removeSubtask(
  items: SubtaskItem[],
  targetId: string
): SubtaskItem[] {
  return items
    .filter((item) => item.id !== targetId)
    .map((item) =>
      item.children.length > 0
        ? { ...item, children: removeSubtask(item.children, targetId) }
        : item
    )
}

export function normalizeSubtasksForSave(items: SubtaskItem[]): SubtaskItem[] {
  const result: SubtaskItem[] = []

  for (const item of items) {
    const trimmedTitle = item.title.trim()
    const normalizedChildren = normalizeSubtasksForSave(item.children)

    if (trimmedTitle === "" && normalizedChildren.length === 0) {
      continue
    }

    result.push({
      ...item,
      title: trimmedTitle || "제목 없는 하위 작업",
      children: normalizedChildren,
    })
  }

  return result
}

export function createSubtaskItem(
  id: string,
  title = "",
  status: TaskStatus = "todo"
): SubtaskItem {
  return {
    id,
    title,
    status,
    children: [],
  }
}
