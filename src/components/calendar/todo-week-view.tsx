"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import { addDays, format, startOfDay } from "date-fns"
import { cn } from "cn"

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
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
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
  onSelectDay,
  onOpenTaskDetail,
  onSubtaskStatusChange,
}: {
  taskId: string
  day: Date
  items: SubtaskItem[]
  depth?: number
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
  if (items.length === 0) return null

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1",
        depth === 1
          ? "ml-2 border-l border-border/60 pl-2"
          : "ml-2 border-l border-border/50 pl-2"
      )}
    >
      {items.map((item) => {
        const isDone = item.status === "done"
        return (
          <div key={item.id} className="flex min-w-0 flex-col gap-1">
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
              className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-md bg-background/80 px-1.5 py-1 text-card-foreground inset-ring inset-ring-border outline-none transition-colors hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-background/70 dark:hover:bg-accent/70"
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
            {item.children.length > 0 ? (
              <WeekSubtaskTree
                taskId={taskId}
                day={day}
                items={item.children}
                depth={depth + 1}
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

function getEventsForDay(
  events: CalendarEvent<CalendarTaskData>[],
  day: Date
): CalendarEvent<CalendarTaskData>[] {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)
  return events.filter((event) => event.start < dayEnd && event.end > dayStart)
}

export function TodoWeekView() {
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const {
    onStatusChange,
    onSubtaskStatusChange,
    onOpenTaskDetail,
    onMoveTask,
  } = useTodoCalendarActions()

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
              className={cn(
                "flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-muted-foreground",
                index < days.length - 1 && "border-e border-border/60"
              )}
            >
              <span>{format(zoned, "EEE", { locale: settings.locale })}</span>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full tabular-nums",
                  isToday
                    ? "bg-primary text-primary-foreground font-light"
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
          const dayTasks = getEventsForDay(events, day)

          return (
            <div
              key={day.getTime()}
              role="gridcell"
              data-slot="todo-week-day-column"
              data-today={isToday || undefined}
              onClick={(event) => {
                settings.onSlotClick?.(
                  { date: day, allDay: true, view: "week" },
                  event
                )
              }}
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
                "flex min-h-0 min-w-0 cursor-pointer flex-col overflow-hidden transition-colors",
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
                        <div
                          role="button"
                          tabIndex={0}
                          draggable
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

                        {subtasks.length > 0 ? (
                          <WeekSubtaskTree
                            taskId={task.id}
                            day={day}
                            items={subtasks}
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
