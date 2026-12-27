"use client"

import {
  createContext,
  useContext,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react"
import { cn } from "cn"

import { TaskCard } from "@/components/task-card"
import {
  TaskDetailDialog,
  type TaskDetailSavePayload,
} from "@/components/task-detail-dialog"
import { TaskContextMenu } from "@/components/tasks/task-context-menu"
import { useHideDone } from "@/hooks/use-hide-done"
import { useTaskActions, withoutSubtask } from "@/hooks/use-task-actions"
import { taskRecordToCalendarEvent } from "@/lib/calendar-tasks"
import { formatDateKey } from "@/lib/date-key"
import { applyStatusChange } from "@/lib/subtasks"
import { sortTasks } from "@/lib/task-lists"
import type { SubtaskItem, TaskRecord, TaskStatus } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

interface TaskListContextValue {
  /** 저장 중인 변경까지 반영한 작업 */
  tasks: TaskRecord[]
  openTask: (taskId: string) => void
  changeStatus: (
    task: TaskRecord,
    targetId: string,
    status: TaskStatus
  ) => void
  moveTask: (task: TaskRecord, date: Date | null) => void
  removeTask: (task: TaskRecord) => void
  removeSubtask: (task: TaskRecord, subtask: SubtaskItem) => void
}

const TaskListContext = createContext<TaskListContextValue | null>(null)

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

/** 여러 TaskList가 함께 쓰는 작업 상태와 상세창. */
export function TaskListProvider({
  tasks,
  projects,
  children,
}: {
  tasks: TaskRecord[]
  projects: ProjectItem[]
  children: ReactNode
}) {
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

  const handleSave = (payload: TaskDetailSavePayload) => {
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

  return (
    <TaskListContext value={value}>
      {children}
      <TaskDetailDialog
        task={editingTask ? taskRecordToCalendarEvent(editingTask) : null}
        projects={projects}
        open={editingTask !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditingTaskId(null)
        }}
        onSave={handleSave}
      />
    </TaskListContext>
  )
}

/**
 * 하위 작업 카드 묶음. 카드 밖 왼쪽의 세로줄이 상위 작업과의 관계를 나타낸다.
 * 줄은 맨 아래 카드 높이의 50% 지점(바닥에서 32px 위)에서 끝난다.
 */
function SubtaskList({
  task,
  items,
  hideDone,
}: {
  task: TaskRecord
  items: SubtaskItem[]
  hideDone: boolean
}) {
  const { openTask, changeStatus, removeSubtask } = useTaskList()
  const visible = sortTasks(items).filter(
    (item) => !hideDone || item.status !== "done"
  )
  if (visible.length === 0) return null

  return (
    <ul className="relative ml-2 flex flex-col gap-2 pl-4.5 before:absolute before:top-0 before:bottom-8 before:left-0 before:w-0.5 before:rounded-full before:bg-muted-foreground/40">
      {visible.map((item) => (
        <li key={item.id} className="flex flex-col gap-2">
          <TaskContextMenu
            kind="subtask"
            onOpen={() => openTask(task.id)}
            onDelete={() => removeSubtask(task, item)}
          >
            <TaskCard
              title={item.title}
              status={item.status}
              subtasks={item.children}
              onStatusChange={(status) => changeStatus(task, item.id, status)}
              onClick={() => openTask(task.id)}
            />
          </TaskContextMenu>
          <SubtaskList
            task={task}
            items={item.children}
            hideDone={hideDone}
          />
        </li>
      ))}
    </ul>
  )
}

interface TaskListProps {
  /** 이 목록에 보일 작업. 생략하면 Provider의 전부. */
  tasks?: TaskRecord[]
  showProject?: boolean
  /** 예정일 표시. 마감일은 항상 보인다. */
  showDate?: boolean
  /** 마감일이 며칠 지났는지 표시 */
  showLateDue?: boolean
  /** 우선순위로 다시 정렬하지 않고 받은 순서대로 보인다. */
  keepOrder?: boolean
  className?: string
}

/** TaskListProvider 안에서 쓴다. 완료한 작업은 맨 아래. */
export function TaskList({
  tasks,
  showProject = false,
  showDate = false,
  showLateDue = false,
  keepOrder = false,
  className,
}: TaskListProps) {
  const context = useTaskList()
  const [hideDone] = useHideDone()
  const all = tasks ?? context.tasks
  const visible = (keepOrder ? all : sortTasks(all)).filter(
    (task) => !hideDone || task.status !== "done"
  )
  const hiddenCount = all.length - visible.length

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <ul className="flex flex-col gap-4 empty:hidden">
        {visible.map((task) => (
          <li key={task.id} className="flex flex-col gap-2">
            <TaskContextMenu
              scheduledDate={task.scheduledDate}
              onOpen={() => context.openTask(task.id)}
              onMove={(date) => context.moveTask(task, date)}
              onDelete={() => context.removeTask(task)}
            >
              <TaskCard
                title={task.title}
                status={task.status}
                projectName={showProject ? task.projectName : undefined}
                scheduledDate={showDate ? task.scheduledDate : undefined}
                dueDate={task.dueDate}
                showLateDue={showLateDue}
                priority={task.priority}
                subtasks={task.subtasks}
                onStatusChange={(status) =>
                  context.changeStatus(task, task.id, status)
                }
                onClick={() => context.openTask(task.id)}
              />
            </TaskContextMenu>
            <SubtaskList
              task={task}
              items={task.subtasks}
              hideDone={hideDone}
            />
          </li>
        ))}
      </ul>
      {hiddenCount > 0 ? (
        <p className="px-1 text-xs text-muted-foreground">
          완료한 작업 {hiddenCount}개 숨김
        </p>
      ) : null}
    </div>
  )
}
