"use client"

import {
  Fragment,
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react"
import { cn } from "cn"

import { TaskActionSheet } from "@/components/mobile/task-action-sheet"
import { TaskDetailSheet } from "@/components/mobile/task-detail-sheet"
import { TaskRow } from "@/components/mobile/task-row"
import { useHideDone } from "@/hooks/use-hide-done"
import { findSubtask } from "@/hooks/use-task-actions"
import {
  TaskListContext,
  useTaskList,
  useTaskListState,
} from "@/hooks/use-task-list"
import { taskRecordToCalendarEvent } from "@/lib/calendar-tasks"
import { countSubtasks } from "@/lib/subtasks"
import { sortTasks } from "@/lib/task-lists"
import type {
  SubtaskItem,
  TaskPriority,
  TaskRecord,
  TaskStatus,
} from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

interface MenuRequest {
  taskId: string
  subtaskId?: string
}

/** 목록의 줄이 동작 메뉴를 여는 통로 */
const MenuContext = createContext<((menu: MenuRequest) => void) | null>(null)

/** 여러 MobileTaskList가 함께 쓰는 작업 상태, 상세창, 동작 메뉴. */
export function MobileTaskListProvider({
  tasks,
  projects,
  children,
}: {
  tasks: TaskRecord[]
  projects: ProjectItem[]
  children: ReactNode
}) {
  const { value, editingTask, closeTask, saveTask } = useTaskListState(tasks)
  // id로 기억해야 저장 중인 변경이 반영된 작업을 다시 찾는다.
  const [menu, setMenu] = useState<MenuRequest | null>(null)
  const menuTask = menu
    ? value.tasks.find((task) => task.id === menu.taskId)
    : undefined
  const menuSubtask =
    menuTask && menu?.subtaskId
      ? findSubtask(menuTask.subtasks, menu.subtaskId)
      : undefined

  const target = !menuTask
    ? null
    : menu?.subtaskId
      ? menuSubtask
        ? { title: menuSubtask.title, kind: "subtask" as const }
        : null
      : {
          title: menuTask.title,
          kind: "task" as const,
          scheduledDate: menuTask.scheduledDate,
        }

  return (
    <TaskListContext value={value}>
      <MenuContext value={setMenu}>{children}</MenuContext>
      <TaskActionSheet
        target={target}
        onOpenChange={(open) => {
          if (!open) setMenu(null)
        }}
        onOpen={() => {
          if (menuTask) value.openTask(menuTask.id)
        }}
        onMove={(date) => {
          if (menuTask) value.moveTask(menuTask, date)
        }}
        onDelete={() => {
          if (!menuTask) return
          if (menuSubtask) value.removeSubtask(menuTask, menuSubtask)
          else value.removeTask(menuTask)
        }}
      />
      <TaskDetailSheet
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

interface TreeTask {
  id: string
  title: string
  status: TaskStatus
  projectName?: string
  scheduledDate?: string | null
  dueDate?: string | null
  priority?: TaskPriority
  subtasks: SubtaskItem[]
}

interface TreeActions {
  onOpen(): void
  onMenu(subtask?: SubtaskItem): void
  onStatusChange(targetId: string, status: TaskStatus): void
  onComplete(targetId: string): void
}

function SubtaskRows({
  items,
  depth,
  hideDone,
  ...actions
}: TreeActions & {
  items: SubtaskItem[]
  depth: number
  hideDone: boolean
}) {
  return sortTasks(items)
    .filter((item) => !hideDone || item.status !== "done")
    .map((item) => (
      <Fragment key={item.id}>
        <TaskRow
          title={item.title}
          status={item.status}
          depth={depth}
          subtaskCounts={countSubtasks(item.children)}
          onStatusChange={(status) => actions.onStatusChange(item.id, status)}
          onOpen={actions.onOpen}
          onMenu={() => actions.onMenu(item)}
          onComplete={() => actions.onComplete(item.id)}
        />
        <SubtaskRows
          {...actions}
          items={item.children}
          depth={depth + 1}
          hideDone={hideDone}
        />
      </Fragment>
    ))
}

/** 작업 한 줄과 그 아래에 항상 펼친 하위 작업 줄. 캘린더도 쓴다. */
export function TaskRowTree({
  task,
  hideDone,
  showProject = false,
  showDate = false,
  showLateDue = false,
  ...actions
}: TreeActions & {
  task: TreeTask
  hideDone: boolean
  showProject?: boolean
  showDate?: boolean
  showLateDue?: boolean
}) {
  return (
    <>
      <TaskRow
        title={task.title}
        status={task.status}
        projectName={showProject ? task.projectName : undefined}
        scheduledDate={showDate ? task.scheduledDate : undefined}
        dueDate={task.dueDate}
        showLateDue={showLateDue}
        priority={task.priority}
        subtaskCounts={countSubtasks(task.subtasks)}
        onStatusChange={(status) => actions.onStatusChange(task.id, status)}
        onOpen={actions.onOpen}
        onMenu={() => actions.onMenu()}
        onComplete={() => actions.onComplete(task.id)}
      />
      <SubtaskRows
        {...actions}
        items={task.subtasks}
        depth={1}
        hideDone={hideDone}
      />
    </>
  )
}

/** MobileTaskListProvider 안에서 쓴다. 완료한 작업은 맨 아래. */
export function MobileTaskList({
  tasks,
  showProject = false,
  showDate = false,
  showLateDue = false,
  keepOrder = false,
  className,
}: {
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
}) {
  const context = useTaskList()
  const openMenu = useContext(MenuContext)
  const [hideDone] = useHideDone()
  const all = tasks ?? context.tasks
  const visible = (keepOrder ? all : sortTasks(all)).filter(
    (task) => !hideDone || task.status !== "done"
  )
  const hiddenCount = all.length - visible.length

  return (
    <div className={cn("flex flex-col", className)}>
      <ul className="flex flex-col empty:hidden">
        {visible.map((task) => (
          <li key={task.id}>
            <TaskRowTree
              task={task}
              hideDone={hideDone}
              showProject={showProject}
              showDate={showDate}
              showLateDue={showLateDue}
              onOpen={() => context.openTask(task.id)}
              onMenu={(subtask) =>
                openMenu?.({ taskId: task.id, subtaskId: subtask?.id })
              }
              onStatusChange={(targetId, status) =>
                context.changeStatus(task, targetId, status)
              }
              onComplete={(targetId) => context.completeTask(task, targetId)}
            />
          </li>
        ))}
      </ul>
      {hiddenCount > 0 ? (
        <p className="px-4 py-2 text-xs text-muted-foreground">
          완료한 작업 {hiddenCount}개 숨김
        </p>
      ) : null}
    </div>
  )
}
