"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import {
  differenceInCalendarDays,
  format,
  isSameYear,
  startOfDay,
} from "date-fns"
import { ko } from "date-fns/locale"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { NEW_TASK_DRAFT_ID } from "@/lib/calendar-tasks"
import { formatDateKey, parseDateKey } from "@/lib/date-key"
import {
  addChildSubtask as addChildSubtaskItem,
  addRootSubtask,
  applyStatusChange,
  countSubtasks,
  createSubtaskItem,
  normalizeSubtasksForSave,
  reconcileTaskTree,
  removeSubtask as removeSubtaskItem,
  updateSubtask,
} from "@/lib/subtasks"
import type {
  CalendarTaskData,
  SubtaskItem,
  TaskPriority,
  TaskStatus,
} from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

/** "12월 28일 월요일". 올해가 아니면 연도를 붙인다. */
export function formatTaskDate(date: Date) {
  return format(
    date,
    isSameYear(date, new Date()) ? "M월 d일 EEEE" : "yyyy년 M월 d일 EEEE",
    { locale: ko }
  )
}

/** 모바일 칩의 날짜: "오늘", "내일", "12월 30일 (수)" */
export function formatShortTaskDate(date: Date) {
  const diff = differenceInCalendarDays(date, new Date())
  if (diff === 0) return "오늘"
  if (diff === 1) return "내일"
  return format(
    date,
    isSameYear(date, new Date()) ? "M월 d일 (EEE)" : "yyyy년 M월 d일 (EEE)",
    { locale: ko }
  )
}

/** 모바일 칩의 마감일: "마감 오늘", "마감 12/30" */
export function formatShortDueDate(date: Date) {
  const diff = differenceInCalendarDays(date, new Date())
  if (diff === 0) return "마감 오늘"
  if (diff === 1) return "마감 내일"
  return `마감 ${format(date, isSameYear(date, new Date()) ? "M/d" : "yyyy/M/d")}`
}

/** "오늘", "내일", "3일 뒤", "2일 지남" */
export function formatRelativeDay(diff: number) {
  if (diff === 0) return "오늘"
  if (diff === 1) return "내일"
  return diff > 0 ? `${diff}일 뒤` : `${-diff}일 지남`
}

export interface TaskDetailSavePayload {
  id: string
  title: string
  /** null이면 날짜 없음 */
  date: Date | null
  status: TaskStatus
  projectId: string | null
  projectName?: string
  description: string
  priority: TaskPriority
  /** yyyy-MM-dd, null이면 마감일 없음 */
  dueDate: string | null
  subtasks: SubtaskItem[]
}

/** 저장할 내용이 같은지 비교하기 위한 값 */
function toCompareKey(payload: TaskDetailSavePayload) {
  const subtasks = (items: SubtaskItem[]): unknown[] =>
    items.map((item) => [
      item.id,
      item.title,
      item.status,
      subtasks(item.children),
    ])

  return JSON.stringify([
    payload.title,
    payload.date && formatDateKey(payload.date),
    payload.status,
    payload.projectId,
    payload.description,
    payload.priority,
    payload.dueDate,
    subtasks(payload.subtasks),
  ])
}

/**
 * 상세창의 편집 상태. PC와 모바일 상세창이 함께 쓴다.
 * 작업마다 새로 마운트해서(key) 쓴다.
 */
export function useTaskDetailForm({
  task,
  projects,
  onSave,
  onClose,
}: {
  task: CalendarEvent<CalendarTaskData>
  projects: ProjectItem[]
  onSave: (payload: TaskDetailSavePayload) => void
  onClose: () => void
}) {
  const [draftTitle, setDraftTitle] = useState(task.title)
  const [draftStatus, setDraftStatus] = useState<TaskStatus>(
    task.data?.status ?? "todo"
  )
  const [draftDate, setDraftDate] = useState<Date | null>(() =>
    task.data?.unscheduled ? null : startOfDay(task.start)
  )
  const [draftProjectId, setDraftProjectId] = useState<string | null>(() => {
    if (task.data?.projectId !== undefined) {
      return task.data.projectId
    }
    if (task.data?.projectName) {
      return (
        projects.find((project) => project.name === task.data?.projectName)
          ?.id ?? null
      )
    }
    return null
  })
  const selectedProject = useMemo(
    () => projects.find((project) => project.id === draftProjectId),
    [projects, draftProjectId]
  )
  const [draftSubtasks, setDraftSubtasks] = useState<SubtaskItem[]>(
    task.data?.subtasks ?? []
  )
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [autoFocusId, setAutoFocusId] = useState<string | null>(null)
  const [draftDescription, setDraftDescription] = useState(
    task.data?.description ?? ""
  )
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("")
  const [draftPriority, setDraftPriority] = useState<TaskPriority>(
    task.data?.priority ?? "none"
  )
  const [draftDueDate, setDraftDueDate] = useState<string | null>(
    task.data?.dueDate ?? null
  )
  // 열었을 때의 내용. 이것과 같으면 저장하지 않는다.
  const [original] = useState<TaskDetailSavePayload>(() => ({
    id: task.id,
    title: task.title.trim(),
    date: draftDate,
    status: draftStatus,
    projectId: draftProjectId,
    description: draftDescription,
    priority: draftPriority,
    dueDate: draftDueDate,
    subtasks: normalizeSubtasksForSave(draftSubtasks),
  }))
  const closedRef = useRef(false)
  const isNewTask = task.id === NEW_TASK_DRAFT_ID
  const saveLabel = isNewTask ? "작업 추가" : "저장"
  const dayDiff = draftDate
    ? differenceInCalendarDays(draftDate, new Date())
    : 0
  const dueDate = draftDueDate ? parseDateKey(draftDueDate) : null
  const dueDiff = dueDate ? differenceInCalendarDays(dueDate, new Date()) : 0
  const isDone = draftStatus === "done"

  const subtaskCounts = useMemo(
    () => countSubtasks(draftSubtasks),
    [draftSubtasks]
  )

  const handleAddRootSubtask = () => {
    const newItem = createSubtaskItem(crypto.randomUUID())
    setDraftSubtasks((current) => addRootSubtask(current, newItem))
    setAutoFocusId(newItem.id)
  }

  const handleAddChildSubtask = (parentId: string) => {
    const newItem = createSubtaskItem(crypto.randomUUID())
    setDraftSubtasks((current) =>
      addChildSubtaskItem(current, parentId, newItem)
    )
    setExpandedIds((current) => ({ ...current, [parentId]: true }))
    setAutoFocusId(newItem.id)
  }

  const handleAddSiblingSubtask = (parentId: string | null) => {
    if (parentId === null) {
      handleAddRootSubtask()
      return
    }
    handleAddChildSubtask(parentId)
  }

  const handleSubtaskTitleChange = (targetId: string, title: string) => {
    setDraftSubtasks((current) => updateSubtask(current, targetId, { title }))
  }

  /** 작업과 하위 작업의 상태는 함께 움직인다(D12). */
  const handleStatusChange = (targetId: string, status: TaskStatus) => {
    const next = applyStatusChange(
      { id: task.id, status: draftStatus, subtasks: draftSubtasks },
      targetId,
      status
    )
    setDraftStatus(next.status)
    setDraftSubtasks(next.subtasks)
  }

  const handleRemoveSubtask = (targetId: string) => {
    setDraftSubtasks((current) => removeSubtaskItem(current, targetId))
  }

  const handleToggleExpand = (id: string, open: boolean) => {
    setExpandedIds((current) => ({ ...current, [id]: open }))
  }

  /** 아래 입력칸에 적은 내용을 새 하위 작업으로 붙인 목록 */
  const withNewSubtask = useCallback(
    (items: SubtaskItem[]) => {
      const title = newSubtaskTitle.trim()
      if (!title) return items
      return addRootSubtask(items, {
        ...createSubtaskItem(crypto.randomUUID()),
        title,
      })
    },
    [newSubtaskTitle]
  )

  const handleSubmitNewSubtask = () => {
    setDraftSubtasks(withNewSubtask(draftSubtasks))
    setNewSubtaskTitle("")
  }

  /** 저장할 것이 있으면 저장하고 닫는다. 닫는 모든 동작이 여기를 지난다. */
  const handleClose = useCallback(() => {
    // Esc와 바깥 클릭처럼 닫기가 겹쳐도 한 번만 저장한다.
    if (closedRef.current) return
    closedRef.current = true

    const edited: TaskDetailSavePayload = {
      id: task.id,
      title: draftTitle.trim() || task.title.trim(),
      date: draftDate && startOfDay(draftDate),
      status: draftStatus,
      projectId: draftProjectId,
      projectName: selectedProject?.name,
      description: draftDescription,
      priority: draftPriority,
      dueDate: draftDueDate,
      subtasks: normalizeSubtasksForSave(withNewSubtask(draftSubtasks)),
    }

    if (toCompareKey(edited) !== toCompareKey(original)) {
      const { status, subtasks } = reconcileTaskTree(original, edited)
      onSave({ ...edited, status, subtasks })
    }
    onClose()
  }, [
    draftDate,
    draftDescription,
    draftDueDate,
    draftPriority,
    draftProjectId,
    draftStatus,
    draftSubtasks,
    draftTitle,
    onClose,
    onSave,
    original,
    selectedProject?.name,
    task.id,
    task.title,
    withNewSubtask,
  ])

  return {
    isNewTask,
    saveLabel,
    isDone,
    status: draftStatus,
    title: draftTitle,
    setTitle: setDraftTitle,
    description: draftDescription,
    setDescription: setDraftDescription,
    date: draftDate,
    setDate: setDraftDate,
    dueDate,
    setDueDate: (date: Date | null) =>
      setDraftDueDate(date ? formatDateKey(date) : null),
    dateOverdue: dayDiff < 0 && !isDone,
    dueOverdue: dueDiff < 0 && !isDone,
    projectId: draftProjectId,
    setProjectId: setDraftProjectId,
    selectedProject,
    priority: draftPriority,
    setPriority: setDraftPriority,
    subtasks: draftSubtasks,
    subtaskCounts,
    autoFocusId,
    expandedIds,
    toggleExpand: handleToggleExpand,
    changeStatus: handleStatusChange,
    changeSubtaskTitle: handleSubtaskTitleChange,
    addChildSubtask: handleAddChildSubtask,
    addSiblingSubtask: handleAddSiblingSubtask,
    removeSubtask: handleRemoveSubtask,
    newSubtaskTitle,
    setNewSubtaskTitle,
    submitNewSubtask: handleSubmitNewSubtask,
    close: handleClose,
  }
}
