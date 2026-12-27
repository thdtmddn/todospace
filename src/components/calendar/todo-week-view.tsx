"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import { addDays, format } from "date-fns"
import { cn } from "cn"

import {
  getTaskDates,
  getTaskEventsForDay,
  isDueCopy,
  isDueOn,
  hasOverdueTask,
} from "@/components/calendar/calendar-day"
import { useTodoCalendarActions } from "@/components/calendar/todo-calendar-context"
import {
  useEventCalendarSelector,
  useEventCalendarSettings,
  useEventCalendarViewConfig,
} from "@/components/reui/event-calendar/event-calendar"
import {
  getDayKey,
  getRangeKey,
  toZoned,
  zonedStartOfDay,
} from "@/components/reui/event-calendar/event-calendar-lib"
import type {
  CalendarEvent,
  EventCalendarDateRange,
} from "@/components/reui/event-calendar/event-calendar-types"
import { Badge } from "@/components/reui/badge"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { TaskContextMenu } from "@/components/tasks/task-context-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useHideDone } from "@/hooks/use-hide-done"
import { useToday } from "@/hooks/use-today"
import { PRIORITY_CHIP_CLASS_NAME } from "@/lib/priority-tint"
import { countSubtasks } from "@/lib/subtasks"
import type {
  CalendarTaskData,
  SubtaskItem,
  TaskStatus,
} from "@/types/calendar"

const subscribeToClock = () => () => {}
const noTodayKey = () => ""

function WeekSubtaskTree({
  taskId,
  day,
  items,
  depth = 1,
  hideDone,
  onDeleteSubtask,
  onSelectDay,
  onOpenTaskDetail,
  onSubtaskStatusChange,
}: {
  taskId: string
  day: Date
  items: SubtaskItem[]
  depth?: number
  hideDone: boolean
  onDeleteSubtask: (taskId: string, subtask: SubtaskItem) => void
  onSelectDay: (
    day: Date,
    event: React.MouseEvent<HTMLDivElement>
  ) => void
  onOpenTaskDetail: (taskId: string) => void
  onSubtaskStatusChange: (
    taskId: string,
    subtaskId: string,
    subtaskTitle: string,
    nextStatus: TaskStatus
  ) => void
}) {
  const visible = hideDone
    ? items.filter((item) => item.status !== "done")
    : items
  if (visible.length === 0) return null

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1",
        depth === 1
          ? "ml-2 border-l border-border/60 pl-2"
          : "ml-2 border-l border-border/50 pl-2"
      )}
    >
      {visible.map((item) => {
        const isDone = item.status === "done"
        return (
          <div key={item.id} className="flex min-w-0 flex-col gap-1">
            <TaskContextMenu
              kind="subtask"
              onOpen={() => onOpenTaskDetail(taskId)}
              onDelete={() => onDeleteSubtask(taskId, item)}
            >
              <div
                role="button"
                tabIndex={0}
                onClick={(event) => {
                  event.stopPropagation()
                  onSelectDay(day, event)
                  onOpenTaskDetail(taskId)
                }}
                onKeyDown={(event) => {
                  if (
                    event.target === event.currentTarget &&
                    (event.key === "Enter" || event.key === " ")
                  ) {
                    event.preventDefault()
                    event.stopPropagation()
                    onOpenTaskDetail(taskId)
                  }
                }}
                // 깊은 하위 작업은 줄어들지 않고 열 밖으로 넘어가 Shift+휠로 가로 스크롤한다.
                className="flex min-w-24 cursor-pointer items-center gap-1.5 rounded-md bg-background/80 px-1.5 py-1 text-card-foreground inset-ring inset-ring-border outline-none transition-colors hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-background/70 dark:hover:bg-accent/70"
              >
                <TaskStatusCheckbox
                  status={item.status}
                  taskTitle={item.title}
                  compact
                  onStatusChange={(nextStatus) =>
                    onSubtaskStatusChange(
                      taskId,
                      item.id,
                      item.title,
                      nextStatus
                    )
                  }
                />
                <span
                  title={item.title}
                  className={cn(
                    "min-w-0 flex-1 truncate text-[11px] leading-snug font-medium text-foreground/90",
                    isDone && "text-muted-foreground line-through"
                  )}
                >
                  {item.title}
                </span>
              </div>
            </TaskContextMenu>
            {item.children.length > 0 ? (
              <WeekSubtaskTree
                taskId={taskId}
                day={day}
                items={item.children}
                depth={depth + 1}
                hideDone={hideDone}
                onDeleteSubtask={onDeleteSubtask}
                onSelectDay={onSelectDay}
                onOpenTaskDetail={onOpenTaskDetail}
                onSubtaskStatusChange={onSubtaskStatusChange}
              />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

export function TodoWeekView() {
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const {
    onStatusChange,
    onSubtaskStatusChange,
    onOpenTaskDetail,
    onMoveTask,
    onRescheduleTask,
    onDeleteTask,
    onDeleteSubtask,
    onNewTask,
  } = useTodoCalendarActions()
  const [hideDone] = useHideDone()
  const today = useToday()

  const visibleRange = useEventCalendarSelector<unknown, EventCalendarDateRange>(
    (state) => state.visibleRange,
    {
      isEqual: (a, b) => getRangeKey(a) === getRangeKey(b),
    }
  )
  const events = useEventCalendarSelector<
    CalendarTaskData,
    CalendarEvent<CalendarTaskData>[]
  >((state) => state.events)

  const todayKey = useSyncExternalStore(
    subscribeToClock,
    () => getDayKey(new Date(), settings.timeZone),
    noTodayKey
  )

  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null)
  const [dragOverDayKey, setDragOverDayKey] = useState<string | null>(null)

  const days = useMemo(() => {
    const result: Date[] = []
    let cursor = zonedStartOfDay(visibleRange.start, settings.timeZone)
    while (cursor < visibleRange.end && result.length < 7) {
      result.push(cursor)
      cursor = zonedStartOfDay(
        addDays(toZoned(cursor, settings.timeZone), 1),
        settings.timeZone
      )
    }
    return result
  }, [visibleRange, settings.timeZone])

  const handleDoubleClick = (day: Date, event: React.MouseEvent) => {
    const target = event.target as HTMLElement
    if (
      event.currentTarget.contains(target) &&
      !target.closest("button, [role=button]")
    ) {
      onNewTask(day)
    }
  }

  return (
    <div
      role="grid"
      aria-label="주간 할 일 캘린더"
      data-slot="todo-week-view"
      className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border/60"
    >
      <div
        role="row"
        className="grid shrink-0 grid-cols-7 border-b border-border/60"
      >
        {days.map((day, index) => {
          const zoned = toZoned(day, settings.timeZone)
          const isToday = getDayKey(day, settings.timeZone) === todayKey
          const isOverdueDay = hasOverdueTask(
            day,
            getTaskEventsForDay(events, day),
            today
          )

          return (
            <div
              key={day.getTime()}
              role="columnheader"
              onClick={(event) => {
                settings.onSlotClick?.(
                  { date: day, allDay: true, view: "week" },
                  event
                )
              }}
              onDoubleClick={(event) => handleDoubleClick(day, event)}
              className={cn(
                "flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-muted-foreground select-none",
                index < days.length - 1 && "border-e border-border/60"
              )}
            >
              <span>{format(zoned, "EEE", { locale: settings.locale })}</span>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full tabular-nums",
                  isToday
                    ? "bg-primary text-primary-foreground font-light"
                    : isOverdueDay
                      ? "font-medium text-destructive"
                      : "text-foreground"
                )}
              >
                {format(zoned, "d", { locale: settings.locale })}
              </span>
            </div>
          )
        })}
      </div>

      <div
        role="row"
        className="grid min-h-0 flex-1 grid-cols-7 overflow-hidden"
      >
        {days.map((day, index) => {
          const dayKey = getDayKey(day, settings.timeZone)
          const isToday = dayKey === todayKey
          const allDayTasks = getTaskEventsForDay(events, day)
          const dayTasks = hideDone
            ? allDayTasks.filter((task) => task.data?.status !== "done")
            : allDayTasks

          return (
            <div
              key={day.getTime()}
              role="gridcell"
              data-slot="todo-week-day-column"
              data-today={isToday || undefined}
              onClick={(event) => {
                // 우클릭 메뉴처럼 portal에서 올라온 클릭은 무시한다.
                if (!event.currentTarget.contains(event.target as Node)) return
                settings.onSlotClick?.(
                  { date: day, allDay: true, view: "week" },
                  event
                )
              }}
              onDoubleClick={(event) => handleDoubleClick(day, event)}
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = "move"
                if (dragOverDayKey !== dayKey) {
                  setDragOverDayKey(dayKey)
                }
              }}
              onDragLeave={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null
                  )
                ) {
                  setDragOverDayKey((current) =>
                    current === dayKey ? null : current
                  )
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                const taskId = event.dataTransfer.getData("text/plain")
                setDragOverDayKey(null)
                setDraggingTaskId(null)
                if (taskId) {
                  onMoveTask(taskId, day)
                }
              }}
              className={cn(
                "flex min-h-0 min-w-0 cursor-pointer flex-col overflow-hidden transition-colors select-none",
                index < days.length - 1 && "border-e border-border/60",
                isToday && "bg-primary/4",
                viewConfig.dayClassName?.(day),
                dragOverDayKey === dayKey &&
                  "bg-primary/10 ring-2 ring-inset ring-primary/60"
              )}
            >
              <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
                <div className="flex flex-col gap-1.5 p-1.5">
                  {dayTasks.map((task) => {
                    const status = task.data?.status ?? "todo"
                    const isDone = status === "done"
                    const subtasks = task.data?.subtasks ?? []
                    const subtaskCounts = countSubtasks(subtasks)

                    return (
                      <div key={task.id} className="flex min-w-0 flex-col gap-1">
                        <TaskContextMenu
                          scheduledDate={getTaskDates(task).scheduledDate}
                          onOpen={() => onOpenTaskDetail(task.id)}
                          onMove={(date) => onRescheduleTask(task.id, date)}
                          onDelete={() => onDeleteTask(task.id)}
                        >
                          <div
                            role="button"
                            tabIndex={0}
                            draggable={!isDueCopy(task, day)}
                            onDragStart={(event) => {
                              event.dataTransfer.setData("text/plain", task.id)
                              event.dataTransfer.effectAllowed = "move"
                              setDraggingTaskId(task.id)
                            }}
                            onDragEnd={() => {
                              setDraggingTaskId(null)
                              setDragOverDayKey(null)
                            }}
                            onClick={(event) => {
                              event.stopPropagation()
                              settings.onSlotClick?.(
                                { date: day, allDay: true, view: "week" },
                                event
                              )
                              onOpenTaskDetail(task.id)
                            }}
                            onKeyDown={(event) => {
                              if (
                                event.target === event.currentTarget &&
                                (event.key === "Enter" || event.key === " ")
                              ) {
                                event.preventDefault()
                                event.stopPropagation()
                                onOpenTaskDetail(task.id)
                              }
                            }}
                            className={cn(
                              "flex min-w-0 cursor-grab items-center gap-1.5 rounded-md bg-background/80 px-1.5 py-1.5 text-card-foreground inset-ring inset-ring-border outline-none transition-colors hover:bg-accent/70 active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-background/70 dark:hover:bg-accent/70",
                              PRIORITY_CHIP_CLASS_NAME[
                                  task.data?.status === "done"
                                    ? "none"
                                    : (task.data?.priority ?? "none")
                                ],
                              draggingTaskId === task.id && "opacity-45"
                            )}
                          >
                            <TaskStatusCheckbox
                              status={status}
                              taskTitle={task.title}
                              compact
                              onStatusChange={(nextStatus) =>
                                onStatusChange(task.id, task.title, nextStatus)
                              }
                            />
                            {isDueOn(task, day) ? (
                              <Badge variant="secondary" size="xs">
                                마감
                              </Badge>
                            ) : null}
                            <span
                              className={cn(
                                "min-w-0 flex-1 truncate text-xs font-medium",
                                isDone && "text-muted-foreground line-through"
                              )}
                            >
                              {task.title}
                            </span>
                            {subtaskCounts.total > 0 ? (
                              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                {subtaskCounts.completed}/{subtaskCounts.total}
                              </span>
                            ) : null}
                          </div>
                        </TaskContextMenu>

                        {subtasks.length > 0 ? (
                          <WeekSubtaskTree
                            taskId={task.id}
                            day={day}
                            items={subtasks}
                            hideDone={hideDone}
                            onDeleteSubtask={onDeleteSubtask}
                            onSelectDay={(selectedDay, event) => {
                              settings.onSlotClick?.(
                                {
                                  date: selectedDay,
                                  allDay: true,
                                  view: "week",
                                },
                                event
                              )
                            }}
                            onOpenTaskDetail={onOpenTaskDetail}
                            onSubtaskStatusChange={onSubtaskStatusChange}
                          />
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </div>
          )
        })}
      </div>
    </div>
  )
}
