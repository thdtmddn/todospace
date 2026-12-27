"use client"

import {
  createContext,
  useContext,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
} from "react"

import {
  findSubtask,
  useTaskActions,
  withoutSubtask,
} from "@/hooks/use-task-actions"
import type { TaskDetailSavePayload } from "@/hooks/use-task-detail-form"
import { formatDateKey } from "@/lib/date-key"
import { applyStatusChange } from "@/lib/subtasks"
import type { SubtaskItem, TaskRecord, TaskStatus } from "@/types/calendar"

export interface TaskListContextValue {
  /** 저장 중인 변경까지 반영한 작업 */
  tasks: TaskRecord[]
  openTask: (taskId: string) => void
  changeStatus: (
    task: TaskRecord,
    targetId: string,
    status: TaskStatus
  ) => void
  /** 완료/미완료를 뒤집는다. 완료하면 '되돌리기' 알림을 띄운다. */
  completeTask: (task: TaskRecord, targetId: string) => void
  moveTask: (task: TaskRecord, date: Date | null) => void
  removeTask: (task: TaskRecord) => void
  removeSubtask: (task: TaskRecord, subtask: SubtaskItem) => void
}

export const TaskListContext = createContext<TaskListContextValue | null>(null)

export function useTaskList() {
  const context = useContext(TaskListContext)
  if (!context) {
    throw new Error("TaskListProvider 안에서만 쓸 수 있습니다.")
  }
  return context
}

type Patch = (tasks: TaskRecord[]) => TaskRecord[]

function patchTask(taskId: string, patch: Partial<TaskRecord>): Patch {
  return (tasks) =>
    tasks.map((task) => (task.id === taskId ? { ...task, ...patch } : task))
}

/** 저장 전에 화면에 쓸 완료 시각. 실제 값은 DB에 남긴 뒤 다시 읽는다. */
function completedAtFor(task: TaskRecord, status: TaskStatus) {
  return status === "done"
    ? (task.completedAt ?? new Date().toISOString())
    : null
}

/** 작업 목록의 낙관적 상태와 동작. PC와 모바일의 Provider가 함께 쓴다. */
export function useTaskListState(tasks: TaskRecord[]) {
  const actions = useTaskActions()
  const [, startTransition] = useTransition()
  const [optimisticTasks, addPatch] = useOptimistic(
    tasks,
    (current: TaskRecord[], patch: Patch) => patch(current)
  )
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const editingTask = optimisticTasks.find((task) => task.id === editingTaskId)

  const value = useMemo<TaskListContextValue>(() => {
    const run = (patch: Patch, save: () => Promise<boolean>) => {
      startTransition(async () => {
        addPatch(patch)
        await save()
      })
    }

    return {
      tasks: optimisticTasks,
      openTask: setEditingTaskId,
      changeStatus(task, targetId, status) {
        const next = applyStatusChange(task, targetId, status)
        if (next.changes.length === 0) return
        run(
          patchTask(task.id, {
            status: next.status,
            completedAt: completedAtFor(task, next.status),
            subtasks: next.subtasks,
          }),
          () => actions.changeStatus(next.changes)
        )
      },
      completeTask(task, targetId) {
        const target =
          targetId === task.id ? task : findSubtask(task.subtasks, targetId)
        if (!target) return
        const completing = target.status !== "done"
        const next = applyStatusChange(
          task,
          targetId,
          completing ? "done" : "todo"
        )
        if (next.changes.length === 0) return
        run(
          patchTask(task.id, {
            status: next.status,
            completedAt: completedAtFor(task, next.status),
            subtasks: next.subtasks,
          }),
          () =>
            actions.changeStatus(
              next.changes,
              completing ? { tree: task, title: target.title } : undefined
            )
        )
      },
      moveTask(task, date) {
        run(
          patchTask(task.id, {
            scheduledDate: date && formatDateKey(date),
          }),
          () => actions.moveTask(task, date)
        )
      },
      removeTask(task) {
        run(
          (current) => current.filter((item) => item.id !== task.id),
          () => actions.removeTask(task)
        )
      },
      removeSubtask(task, subtask) {
        const next = withoutSubtask(task, subtask.id)
        run(
          patchTask(task.id, {
            status: next.status,
            completedAt: completedAtFor(task, next.status),
            subtasks: next.subtasks,
          }),
          () => actions.removeSubtask(task, subtask)
        )
      },
    }
  }, [optimisticTasks, actions, addPatch])

  const saveTask = (payload: TaskDetailSavePayload) => {
    const { date, ...rest } = payload
    startTransition(async () => {
      addPatch(
        patchTask(payload.id, {
          ...rest,
          completedAt: editingTask
            ? completedAtFor(editingTask, payload.status)
            : null,
          scheduledDate: date && formatDateKey(date),
        })
      )
      await actions.saveFromDialog(payload)
    })
  }

  return {
    value,
    editingTask,
    closeTask: () => setEditingTaskId(null),
    saveTask,
  }
}
