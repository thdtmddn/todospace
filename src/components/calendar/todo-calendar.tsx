"use client"

import {
  Suspense,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react"
import { useRouter } from "next/navigation"
import { addDays, format, isSameDay, startOfDay } from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"
import { CalendarCheck2Icon } from "lucide-react"
import { toast } from "sonner"

import { CalendarViewToggle } from "@/components/calendar/calendar-view-toggle"
import { TodoCalendarActionsProvider } from "@/components/calendar/todo-calendar-context"
import { TodoMonthView } from "@/components/calendar/todo-month-view"
import { TodoWeekView } from "@/components/calendar/todo-week-view"
import { Badge } from "@/components/reui/badge"
import {
  EventCalendar,
  type EventCalendarRenderEventProps,
} from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import type { EventCalendarI18nOverrides } from "@/components/reui/event-calendar/event-calendar-i18n"
import {
  EventCalendarNav,
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
} from "@/components/reui/event-calendar/event-calendar-nav"
import type {
  CalendarEvent,
  EventCalendarOccurrence,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types"
import {
  TaskDetailDialog,
  type TaskDetailSavePayload,
} from "@/components/task-detail-dialog"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  NEW_TASK_DRAFT_ID,
  createDraftCalendarTask,
  createTaskWithSubtasks,
  taskRecordToCalendarEvent,
  updateSubtaskStatus,
  updateTaskScheduledDate,
  updateTaskStatus,
  updateTaskWithSubtasks,
} from "@/lib/calendar-tasks"
import {
  clearNewTaskRequest,
  getNewTaskRequestServerSnapshot,
  getNewTaskRequestSnapshot,
  subscribeNewTaskRequest,
} from "@/lib/new-task-request"
import { countSubtasks, updateSubtask } from "@/lib/subtasks"
import { createClient } from "@/lib/supabase/client"
import {
  TASK_STATUS_LABEL,
  type CalendarTaskData,
  type TaskRecord,
  type TaskStatus,
} from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

const CALENDAR_I18N: EventCalendarI18nOverrides = {
  labels: {
    today: "오늘",
    previous: "이전",
    next: "다음",
    addEvent: "할 일 추가",
    allDay: "종일",
    more: (count) => `+${count}개 더보기`,
    noEvents: "예정된 할 일이 없습니다",
    loading: "불러오는 중",
    event: "할 일",
    events: (count) => `할 일 ${count}개`,
    selectView: "보기 선택",
    goToDate: "날짜 이동",
    dropNotAllowed: "여기에 놓을 수 없습니다",
    continues: "계속됨",
  },
  viewNames: {
    month: "월간",
    week: "주간",
    day: "일간",
    days: (count) => `${count}일`,
    agenda: "일정",
    resource: "리소스",
  },
  formats: {
    monthTitle: "yyyy년 M월",
    dayTitle: "yyyy년 M월 d일 EEEE",
    monthDayHeader: "EEE",
    monthDayHeaderNarrow: "EEEEE",
    moreDayHeader: "M월 d일 EEEE",
  },
}

const CALENDAR_CLASS_NAMES = {
  monthCell: "flex-col-reverse cursor-pointer",
  monthCellFooter: "h-7 shrink-0 items-center justify-start px-2 pt-1 pb-0.5",
  monthCellContent: "pt-0.5 pb-1",
  monthBarOverlay: "top-7 pt-0.5",
  event:
    "rounded-md bg-background/80 text-card-foreground inset-ring inset-ring-border hover:bg-accent/70 dark:bg-background/70 dark:hover:bg-accent/70 data-selected:bg-accent data-selected:inset-ring-ring/50 px-1.5 py-0.5",
}

const CALENDAR_STYLE = {
  "--ec-month-bar-h": "1.5rem",
} as CSSProperties

const CALENDAR_VIEW_COMPONENTS = {
  month: TodoMonthView,
  week: TodoWeekView,
}

const STATUS_BADGE_VARIANT: Record<
  TaskStatus,
  "outline" | "info-light" | "warning-light" | "success-light"
> = {
  todo: "outline",
  in_progress: "info-light",
  in_review: "warning-light",
  done: "success-light",
}

function renderTaskTooltip({
  occurrence,
}: {
  occurrence: { event: CalendarEvent<CalendarTaskData> }
}) {
  const status = occurrence.event.data?.status ?? "todo"
  const projectName = occurrence.event.data?.projectName

  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-medium">{occurrence.event.title}</span>
      <span className="text-muted-foreground text-xs">
        {projectName ? `${projectName} · ` : ""}
        {TASK_STATUS_LABEL[status]}
      </span>
    </div>
  )
}

export function CalendarSkeleton() {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-5 px-6 py-5">
      <Skeleton className="min-h-0 flex-[3] w-full rounded-xl" />
      <Skeleton className="min-h-0 flex-[2] w-full rounded-xl" />
    </div>
  )
}

interface TodoCalendarProps {
  initialTasks: TaskRecord[]
  initialProjects: ProjectItem[]
}

function TodoCalendarInner({
  initialTasks,
  initialProjects,
}: TodoCalendarProps) {
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    startOfDay(new Date())
  )
  const [events, setEvents] = useState<CalendarEvent<CalendarTaskData>[]>(() =>
    initialTasks.map(taskRecordToCalendarEvent)
  )
  // 캘린더는 화면을 벗어나도 유지되므로, 다른 화면에서 바꾼 내용은
  // 새 initialTasks가 내려올 때 다시 반영한다.
  const [syncedTasks, setSyncedTasks] = useState(initialTasks)
  if (syncedTasks !== initialTasks) {
    setSyncedTasks(initialTasks)
    setEvents(initialTasks.map(taskRecordToCalendarEvent))
  }
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)

  const isCreatingTask = useSyncExternalStore(
    subscribeNewTaskRequest,
    getNewTaskRequestSnapshot,
    getNewTaskRequestServerSnapshot
  )

  const draftTask = useMemo(
    () => createDraftCalendarTask(selectedDate),
    [selectedDate]
  )

  const dialogTask = useMemo(
    () =>
      events.find((event) => event.id === editingTaskId) ??
      (isCreatingTask ? draftTask : null),
    [events, editingTaskId, isCreatingTask, draftTask]
  )

  const handleStatusChange = useCallback(
    async (taskId: string, title: string, nextStatus: TaskStatus) => {
      const previousEvents = events
      setEvents((current) =>
        current.map((event) =>
          event.id === taskId
            ? {
                ...event,
                data: {
                  ...event.data,
                  status: nextStatus,
                },
              }
            : event
        )
      )

      try {
        await updateTaskStatus(createClient(), taskId, nextStatus)
        toast(`상태를 '${TASK_STATUS_LABEL[nextStatus]}'(으)로 변경했습니다`, {
          description: title,
        })
        router.refresh()
      } catch {
        setEvents(previousEvents)
        toast.error("상태 저장에 실패했습니다")
      }
    },
    [events, router]
  )

  const handleSlotClick = useCallback((slot: EventCalendarSlotInfo) => {
    setSelectedDate(startOfDay(slot.date))
  }, [])

  const handleEventClick = useCallback(
    (occurrence: EventCalendarOccurrence<CalendarTaskData>) => {
      setSelectedDate(startOfDay(occurrence.start))
      setEditingTaskId(occurrence.event.id)
    },
    []
  )

  const handleSaveTaskDetail = useCallback(
    async (payload: TaskDetailSavePayload) => {
      const nextStart = startOfDay(payload.date)
      const nextEnd = addDays(nextStart, 1)
      const previousEvents = events

      if (payload.id === NEW_TASK_DRAFT_ID) {
        const hasContent =
          payload.title.trim() !== "" || payload.subtasks.length > 0
        if (!hasContent) return

        const newId = crypto.randomUUID()
        const title = payload.title.trim() || "제목 없는 할 일"
        const newEvent: CalendarEvent<CalendarTaskData> = {
          id: newId,
          title,
          start: nextStart,
          end: nextEnd,
          allDay: true,
          color: "var(--color-blue-500)",
          data: {
            status: payload.status,
            projectId: payload.projectId,
            projectName: payload.projectName,
            description: payload.description,
            subtasks: payload.subtasks,
          },
        }

        setEvents((current) => [...current, newEvent])
        setSelectedDate(nextStart)

        try {
          await createTaskWithSubtasks(createClient(), {
            id: newId,
            title,
            date: nextStart,
            status: payload.status,
            projectId: payload.projectId,
            description: payload.description,
            subtasks: payload.subtasks,
          })
          toast.success("새 작업을 추가했습니다", { description: title })
          router.refresh()
        } catch {
          setEvents((current) => current.filter((event) => event.id !== newId))
          toast.error("새 작업 저장에 실패했습니다")
        }
        return
      }

      const nextTitle = payload.title.trim() || "제목 없는 할 일"
      setEvents((current) =>
        current.map((event) =>
          event.id === payload.id
            ? {
                ...event,
                title: nextTitle,
                start: nextStart,
                end: nextEnd,
                data: {
                  ...event.data,
                  status: payload.status,
                  projectId: payload.projectId,
                  projectName: payload.projectName,
                  description: payload.description,
                  subtasks: payload.subtasks,
                },
              }
            : event
        )
      )
      setSelectedDate(nextStart)

      try {
        await updateTaskWithSubtasks(createClient(), {
          id: payload.id,
          title: nextTitle,
          date: nextStart,
          status: payload.status,
          projectId: payload.projectId,
          description: payload.description,
          subtasks: payload.subtasks,
        })
        toast.success("할 일 설정을 저장했습니다", {
          description: nextTitle,
        })
        router.refresh()
      } catch {
        setEvents(previousEvents)
        toast.error("할 일 저장에 실패했습니다")
      }
    },
    [events, router]
  )

  const getDayClassName = useCallback(
    (day: Date) =>
      isSameDay(day, selectedDate)
        ? "bg-accent/45 ring-1 ring-inset ring-ring/40"
        : undefined,
    [selectedDate]
  )

  const selectedDayTasks = useMemo(() => {
    const dayStart = startOfDay(selectedDate)
    const dayEnd = addDays(dayStart, 1)
    return events.filter(
      (event) => event.start < dayEnd && event.end > dayStart
    )
  }, [events, selectedDate])

  const completedCount = useMemo(
    () =>
      selectedDayTasks.filter((task) => task.data?.status === "done").length,
    [selectedDayTasks]
  )

  const renderTaskCard = useCallback(
    ({ occurrence }: EventCalendarRenderEventProps<CalendarTaskData>) => {
      const status = occurrence.event.data?.status ?? "todo"
      const isDone = status === "done"
      const subtaskCounts = countSubtasks(occurrence.event.data?.subtasks ?? [])

      return (
        <span className="flex w-full min-w-0 items-center gap-1.5">
          <TaskStatusCheckbox
            status={status}
            taskTitle={occurrence.event.title}
            compact
            onStatusChange={(nextStatus) =>
              handleStatusChange(
                occurrence.event.id,
                occurrence.event.title,
                nextStatus
              )
            }
          />
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-xs font-medium",
              isDone && "text-muted-foreground line-through"
            )}
          >
            {occurrence.event.title}
          </span>
          {subtaskCounts.total > 0 ? (
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {subtaskCounts.completed}/{subtaskCounts.total}
            </span>
          ) : null}
        </span>
      )
    },
    [handleStatusChange]
  )

  const handleMoveTask = useCallback(
    async (taskId: string, targetDate: Date) => {
      const nextStart = startOfDay(targetDate)
      const nextEnd = addDays(nextStart, 1)
      const targetEvent = events.find((event) => event.id === taskId)
      if (!targetEvent || isSameDay(targetEvent.start, nextStart)) {
        return
      }

      const previousEvents = events
      const previousSelectedDate = selectedDate
      setEvents((current) =>
        current.map((event) =>
          event.id === taskId
            ? {
                ...event,
                start: nextStart,
                end: nextEnd,
              }
            : event
        )
      )
      setSelectedDate(nextStart)

      try {
        await updateTaskScheduledDate(createClient(), taskId, nextStart)
        toast.success("일정을 이동했습니다", {
          description: `${targetEvent.title} · ${format(nextStart, "M월 d일 (EEE)", { locale: ko })}`,
        })
        router.refresh()
      } catch {
        setEvents(previousEvents)
        setSelectedDate(previousSelectedDate)
        toast.error("일정 이동 저장에 실패했습니다")
      }
    },
    [events, router, selectedDate]
  )

  const handleSubtaskStatusChange = useCallback(
    async (
      taskId: string,
      subtaskId: string,
      subtaskTitle: string,
      nextStatus: TaskStatus
    ) => {
      const previousEvents = events
      setEvents((current) =>
        current.map((event) =>
          event.id === taskId
            ? {
                ...event,
                data: {
                  ...event.data,
                  status: event.data?.status ?? "todo",
                  subtasks: updateSubtask(
                    event.data?.subtasks ?? [],
                    subtaskId,
                    { status: nextStatus }
                  ),
                },
              }
            : event
        )
      )

      try {
        await updateSubtaskStatus(createClient(), subtaskId, nextStatus)
        toast(
          `하위 작업 상태를 '${TASK_STATUS_LABEL[nextStatus]}'(으)로 변경했습니다`,
          { description: subtaskTitle }
        )
        router.refresh()
      } catch {
        setEvents(previousEvents)
        toast.error("하위 작업 상태 저장에 실패했습니다")
      }
    },
    [events, router]
  )

  const calendarActions = useMemo(
    () => ({
      onStatusChange: handleStatusChange,
      onSubtaskStatusChange: handleSubtaskStatusChange,
      onOpenTaskDetail: setEditingTaskId,
      onMoveTask: handleMoveTask,
    }),
    [handleMoveTask, handleStatusChange, handleSubtaskStatusChange]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden bg-background px-6 py-5">
      <Card className="flex min-h-0 w-full flex-[3] flex-col overflow-hidden border border-border bg-card/90 py-0 shadow-xl ring-0 backdrop-blur-md">
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          <TodoCalendarActionsProvider value={calendarActions}>
            <EventCalendar<CalendarTaskData>
              events={events}
              onEventsChange={setEvents}
              defaultDate={selectedDate}
              defaultView="month"
              views={["month", "week"]}
              locale={ko}
              i18n={CALENDAR_I18N}
              scrollMode="contained"
              renderEvent={renderTaskCard}
              renderEventTooltip={renderTaskTooltip}
              eventTooltip={{ side: "top" }}
              classNames={CALENDAR_CLASS_NAMES}
              dayClassName={getDayClassName}
              onSlotClick={handleSlotClick}
              onEventClick={handleEventClick}
              interactions={{ drag: true, resize: false, selectSlot: false }}
              style={CALENDAR_STYLE}
              className="min-h-0 flex-1 w-full"
            >
              <EventCalendarNav>
                <TooltipProvider delay={600} closeDelay={0} timeout={300}>
                  <EventCalendarNavToday />
                  <CalendarViewToggle
                    selectedDate={selectedDate}
                    className="mx-1"
                  />
                  <div className="flex items-center">
                    <EventCalendarNavPrev />
                    <EventCalendarNavNext />
                  </div>
                  <EventCalendarTitle className="ms-3" />
                  <div className="grow" />
                </TooltipProvider>
              </EventCalendarNav>
              <EventCalendarContent components={CALENDAR_VIEW_COMPONENTS} />
            </EventCalendar>
          </TodoCalendarActionsProvider>
        </CardContent>
      </Card>

      <section
        aria-label="선택한 날짜의 할 일"
        className="flex min-h-0 w-full flex-[2] flex-col gap-3 overflow-hidden"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {format(selectedDate, "yyyy년 M월 d일 (EEE)", { locale: ko })}
            </h2>
            <Badge variant="outline">{selectedDayTasks.length}</Badge>
          </div>
          {selectedDayTasks.length > 0 ? (
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              완료 {completedCount} / {selectedDayTasks.length}
            </span>
          ) : null}
        </div>

        {selectedDayTasks.length === 0 ? (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <Empty className="max-w-sm border border-border/60 bg-card/30">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarCheck2Icon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>예정된 할 일이 없습니다</EmptyTitle>
                <EmptyDescription>
                  다른 날짜를 선택하거나 할 일을 이 날짜로 옮겨 관리할 수 있어요.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
            <div className="flex flex-col gap-2 pb-2">
              {selectedDayTasks.map((task) => {
                const status = task.data?.status ?? "todo"
                const isDone = status === "done"
                const subtaskCounts = countSubtasks(task.data?.subtasks ?? [])
                const metaParts: string[] = []
                if (task.data?.projectName) {
                  metaParts.push(task.data.projectName)
                }
                if (subtaskCounts.total > 0) {
                  metaParts.push(
                    `하위 작업 ${subtaskCounts.completed}/${subtaskCounts.total}`
                  )
                }

                return (
                  <Card
                    key={task.id}
                    size="sm"
                    role="button"
                    tabIndex={0}
                    onClick={() => setEditingTaskId(task.id)}
                    onKeyDown={(event) => {
                      if (
                        event.target === event.currentTarget &&
                        (event.key === "Enter" || event.key === " ")
                      ) {
                        event.preventDefault()
                        setEditingTaskId(task.id)
                      }
                    }}
                    className="cursor-pointer border border-border ring-0 outline-none transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <CardContent>
                      <div className="flex items-center gap-3">
                        <TaskStatusCheckbox
                          status={status}
                          taskTitle={task.title}
                          onStatusChange={(nextStatus) =>
                            handleStatusChange(task.id, task.title, nextStatus)
                          }
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className={cn(
                              "truncate text-sm font-medium text-foreground",
                              isDone && "text-muted-foreground line-through"
                            )}
                          >
                            {task.title}
                          </span>
                          {metaParts.length > 0 ? (
                            <span className="truncate text-xs text-muted-foreground">
                              {metaParts.join(" · ")}
                            </span>
                          ) : null}
                        </div>
                        <Badge variant={STATUS_BADGE_VARIANT[status]}>
                          {TASK_STATUS_LABEL[status]}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </ScrollArea>
        )}
      </section>

      <TaskDetailDialog
        task={dialogTask}
        projects={initialProjects}
        open={dialogTask !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingTaskId(null)
            clearNewTaskRequest()
          }
        }}
        onSave={handleSaveTaskDetail}
      />
    </div>
  )
}

export function TodoCalendar({
  initialTasks,
  initialProjects,
}: TodoCalendarProps) {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <TodoCalendarInner
        initialTasks={initialTasks}
        initialProjects={initialProjects}
      />
    </Suspense>
  )
}
