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
