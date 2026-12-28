"use client"

import { memo, type MouseEvent } from "react"
import { format, getDate, getMonth, type Locale } from "date-fns"
import { cn } from "cn"

import { getTaskDates, hasOverdueTask } from "@/components/calendar/calendar-day"
import { toZoned } from "@/components/reui/event-calendar/event-calendar-lib"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { TaskContextMenu } from "@/components/tasks/task-context-menu"
import { PRIORITY_CHIP_CLASS_NAME } from "@/lib/priority-tint"
import { countSubtasks } from "@/lib/subtasks"
import { startTaskDrag } from "@/lib/task-drag"
import type { CalendarTaskData, TaskStatus } from "@/types/calendar"

/** How many task chips fit in a cell without being cut off */
const MAX_CELL_TASKS = 3

/** 칸이 부르는 동작. 늘 같은 객체여야 바뀌지 않은 칸이 다시 그려지지 않는다. */
export interface MonthCellHandlers {
  selectDay: (day: Date, event: MouseEvent<HTMLElement>) => void
  newTask: (day: Date) => void
  openTask: (taskId: string) => void
  changeStatus: (taskId: string, title: string, status: TaskStatus) => void
  rescheduleTask: (taskId: string, date: Date | null) => void
  deleteTask: (taskId: string) => void
  dragOver: (day: Date) => void
  dragLeave: (day: Date) => void
  drop: (taskId: string, day: Date) => void
  dragStart: (taskId: string) => void
  dragEnd: () => void
}

interface TodoMonthCellProps {
  day: Date
  /** 기기와 다른 시간대를 쓸 때만 */
  timeZone: string | undefined
  locale: Locale | undefined
  /** 그날의 작업 전부. 작업이 바뀌지 않으면 같은 배열이어야 한다. */
  tasks: CalendarEvent<CalendarTaskData>[]
  today: string | null
  isToday: boolean
  isLastColumn: boolean
  dayClassName: string | undefined
  isDragOver: boolean
  /** 끌고 있는 작업이 이 칸에 있을 때만 그 id */
  draggingTaskId: string | null
  hideDone: boolean
  simple: boolean
  handlers: MonthCellHandlers
}

export const TodoMonthCell = memo(function TodoMonthCell({
  day,
  timeZone,
  locale,
  tasks,
  today,
  isToday,
  isLastColumn,
  dayClassName,
  isDragOver,
  draggingTaskId,
  hideDone,
  simple,
  handlers,
}: TodoMonthCellProps) {
  const zoned = timeZone ? toZoned(day, timeZone) : day
  const isFirstOfMonth = getDate(zoned) === 1
  const isAlternateMonth = getMonth(zoned) % 2 === 1
  const visibleTasks =
    hideDone || simple
      ? tasks.filter((task) => task.data?.status !== "done")
      : tasks
  const dayTasks = visibleTasks.slice(0, MAX_CELL_TASKS)
  const moreCount = visibleTasks.length - dayTasks.length
  const isOverdueDay = hasOverdueTask(day, tasks, today)

  return (
    <div
      role="gridcell"
      data-slot="todo-month-cell"
      data-today={isToday || undefined}
      onClick={(event) => {
        // 우클릭 메뉴처럼 portal에서 올라온 클릭은 무시한다.
        if (!event.currentTarget.contains(event.target as Node)) {
          return
        }
        handlers.selectDay(day, event)
      }}
      onDoubleClick={(event) => {
        const target = event.target as HTMLElement
        if (
          !simple &&
          event.currentTarget.contains(target) &&
          !target.closest("button, [role=button]")
        ) {
          handlers.newTask(day)
        }
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = "move"
        handlers.dragOver(day)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          handlers.dragLeave(day)
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        handlers.drop(event.dataTransfer.getData("text/plain"), day)
      }}
      className={cn(
        "flex min-h-0 min-w-0 cursor-pointer flex-col gap-1 overflow-hidden p-1.5 select-none transition-colors hover:bg-accent/25",
        !isLastColumn && "border-e border-border/60",
        isAlternateMonth && "bg-muted/15",
        isToday && "bg-primary/5",
        dayClassName,
        isDragOver && "bg-primary/10 ring-2 ring-inset ring-primary/60"
      )}
    >
      <div className="flex shrink-0 items-center gap-1 px-0.5">
        {isFirstOfMonth ? (
          <span className="text-xs font-medium text-muted-foreground">
            {format(zoned, "M월", { locale })}
          </span>
        ) : null}
        <span
          className={cn(
            "flex size-5 items-center justify-center rounded-full text-xs tabular-nums",
            isToday
              ? "bg-primary text-primary-foreground font-light"
              : isOverdueDay
                ? "font-medium text-destructive"
                : isFirstOfMonth
                  ? "font-medium text-foreground"
                  : "text-foreground/85"
          )}
        >
          {getDate(zoned)}
        </span>
        {moreCount > 0 ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              handlers.selectDay(day, event)
            }}
            className="ms-auto cursor-pointer rounded-sm px-1 text-xs font-medium whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            +{moreCount}개
          </button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1">
        {dayTasks.map((task) => {
          const status = task.data?.status ?? "todo"
          const isDone = status === "done"
          const subtaskCounts = countSubtasks(task.data?.subtasks ?? [])

          const chip = (
            <div
              role="button"
              tabIndex={0}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", task.id)
                event.dataTransfer.effectAllowed = "move"
                handlers.dragStart(task.id)
                startTaskDrag({
                  id: task.id,
                  scheduledDate: getTaskDates(task).scheduledDate,
                })
              }}
              onDragEnd={handlers.dragEnd}
              onClick={(event) => {
                event.stopPropagation()
                handlers.selectDay(day, event)
                handlers.openTask(task.id)
              }}
              onKeyDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  (event.key === "Enter" || event.key === " ")
                ) {
                  event.preventDefault()
                  event.stopPropagation()
                  handlers.openTask(task.id)
                }
              }}
              className={cn(
                "flex min-w-0 cursor-grab items-center gap-1.5 rounded-md bg-background/80 px-1.5 py-1 text-card-foreground inset-ring inset-ring-border outline-none transition-colors hover:bg-accent/70 active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-background/70 dark:hover:bg-accent/70",
                PRIORITY_CHIP_CLASS_NAME[
                  isDone ? "none" : (task.data?.priority ?? "none")
                ],
                draggingTaskId === task.id && "opacity-45"
              )}
            >
              {simple ? null : (
                <TaskStatusCheckbox
                  status={status}
                  taskTitle={task.title}
                  compact
                  onStatusChange={(nextStatus) =>
                    handlers.changeStatus(task.id, task.title, nextStatus)
                  }
                />
              )}
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-xs font-medium",
                  isDone && "text-muted-foreground line-through"
                )}
              >
                {task.title}
              </span>
              {task.data?.unscheduled ? (
                <span className="shrink-0 text-xs text-muted-foreground">
                  마감
                </span>
              ) : null}
              {!simple && subtaskCounts.total > 0 ? (
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {subtaskCounts.completed}/{subtaskCounts.total}
                </span>
              ) : null}
            </div>
          )

          // 메뉴의 감싸는 div를 그대로 두어 배치가 같다.
          return simple ? (
            <div key={task.id}>{chip}</div>
          ) : (
            <TaskContextMenu
              key={task.id}
              scheduledDate={getTaskDates(task).scheduledDate}
              onOpen={() => handlers.openTask(task.id)}
              onMove={(date) => handlers.rescheduleTask(task.id, date)}
              onDelete={() => handlers.deleteTask(task.id)}
            >
              {chip}
            </TaskContextMenu>
          )
        })}
      </div>
    </div>
  )
})
