"use client"

import type { ReactNode } from "react"
import { cn } from "cn"

import { TaskCard } from "@/components/task-card"
import { TaskDetailDialog } from "@/components/task-detail-dialog"
import { DraggableTask } from "@/components/tasks/draggable-task"
import { TaskContextMenu } from "@/components/tasks/task-context-menu"
import { useHideDone } from "@/hooks/use-hide-done"
import {
  TaskListContext,
  useTaskList,
  useTaskListState,
} from "@/hooks/use-task-list"
import { taskRecordToCalendarEvent } from "@/lib/calendar-tasks"
import { sortTasks } from "@/lib/task-lists"
import type { SubtaskItem, TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

export { useTaskList }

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
  const { value, editingTask, closeTask, saveTask } = useTaskListState(tasks)

  return (
    <TaskListContext value={value}>
      {children}
      <TaskDetailDialog
        task={editingTask ? taskRecordToCalendarEvent(editingTask) : null}
        projects={projects}
        open={editingTask !== undefined}
        onOpenChange={(open) => {
          if (!open) closeTask()
        }}
        onSave={saveTask}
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
              <DraggableTask task={task}>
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
              </DraggableTask>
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
