"use client"

import {
  Suspense,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react"
import {
  addDays,
  format,
  isSameDay,
  isSameMonth,
  isSameYear,
  startOfDay,
  subMilliseconds,
} from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"
import { CalendarCheck2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  getTaskDates,
  getTaskEventsForDay,
  placeTaskEvents,
  sortTaskEvents,
} from "@/components/calendar/calendar-day"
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
import { TaskCard } from "@/components/task-card"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { HideDoneToggle } from "@/components/tasks/hide-done-toggle"
import { TaskContextMenu } from "@/components/tasks/task-context-menu"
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
import { useHideDone } from "@/hooks/use-hide-done"
import { useTaskActions, withoutSubtask } from "@/hooks/use-task-actions"
import { useToday } from "@/hooks/use-today"
import {
  NEW_TASK_DRAFT_ID,
  createDraftCalendarTask,
  taskRecordToCalendarEvent,
} from "@/lib/calendar-tasks"
import { formatDateKey, parseDateKey } from "@/lib/date-key"
import {
  clearNewTaskRequest,
  getNewTaskRequestServerSnapshot,
  getNewTaskRequestSnapshot,
  requestNewTask,
  subscribeNewTaskRequest,
} from "@/lib/new-task-request"
import { applyStatusChange, countSubtasks } from "@/lib/subtasks"
import { isTaskOverdue } from "@/lib/task-lists"
import {
  TASK_STATUS_LABEL,
  type CalendarTaskData,
  type SubtaskItem,
  type TaskRecord,
  type TaskStatus,
} from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

/** "2026년 12월 6일 - 12일". 달이나 해가 다르면 뒤쪽에도 붙인다. */
function formatWeekTitle(start: Date, end: Date) {
  const endFormat = !isSameYear(start, end)
    ? "yyyy년 M월 d일"
    : !isSameMonth(start, end)
      ? "M월 d일"
      : "d일"
  return `${format(start, "yyyy년 M월 d일")} - ${format(end, endFormat)}`
}

const CALENDAR_I18N: EventCalendarI18nOverrides = {
  // 보기는 월간과 주간뿐이다.
  functions: {
    formatTitle: (view, { date, activeRange }) =>
      view === "week"
        ? formatWeekTitle(
            activeRange.start,
            subMilliseconds(activeRange.end, 1)
          )
        : format(date, "yyyy년 M월"),
  },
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
  const actions = useTaskActions()
  const [hideDone] = useHideDone()
  const today = useToday()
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

  /** 한 작업만 바꾼다. 저장에 실패하면 그 작업만 이전 상태로 돌린다. */
  const patchEvent = useCallback(
    (
      previous: CalendarEvent<CalendarTaskData>,
      next: CalendarEvent<CalendarTaskData>
    ) => {
      const replace = (value: CalendarEvent<CalendarTaskData>) =>
        setEvents((current) =>
          current.map((event) => (event.id === value.id ? value : event))
        )
      replace(next)
      return () => replace(previous)
    },
    []
  )

  /** 작업과 하위 작업의 상태는 함께 움직인다(D12). */
  const changeStatus = useCallback(
    async (
      taskId: string,
      targetId: string,
      nextStatus: TaskStatus,
      message: string,
      title: string
    ) => {
      const event = events.find((item) => item.id === taskId)
      if (!event) return
      const next = applyStatusChange(
        {
          id: taskId,
          status: event.data?.status ?? "todo",
          subtasks: event.data?.subtasks ?? [],
        },
        targetId,
        nextStatus
      )
      if (next.changes.length === 0) return

      const rollback = patchEvent(event, {
        ...event,
        data: {
          ...event.data,
          status: next.status,
          subtasks: next.subtasks,
        },
      })
      if (await actions.changeStatus(next.changes)) {
        toast(message, { description: title })
      } else {
        rollback()
      }
    },
    [actions, events, patchEvent]
  )

  const handleStatusChange = useCallback(
    (taskId: string, title: string, nextStatus: TaskStatus) =>
      changeStatus(
        taskId,
        taskId,
        nextStatus,
        `상태를 '${TASK_STATUS_LABEL[nextStatus]}'(으)로 변경했습니다`,
        title
      ),
    [changeStatus]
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
      const unscheduled = payload.date === null
      const nextStart = startOfDay(payload.date ?? new Date())
      const isNew = payload.id === NEW_TASK_DRAFT_ID

      if (
        isNew &&
        payload.title.trim() === "" &&
        payload.description.trim() === "" &&
        payload.subtasks.length === 0
      ) {
        return
      }

      const previous = events.find((event) => event.id === payload.id)
      const nextEvent: CalendarEvent<CalendarTaskData> = {
        ...previous,
        id: isNew ? crypto.randomUUID() : payload.id,
        title: payload.title.trim() || "제목 없는 할 일",
        start: nextStart,
        end: addDays(nextStart, 1),
        allDay: true,
        color: "var(--color-blue-500)",
        data: {
          ...previous?.data,
          status: payload.status,
          projectId: payload.projectId,
          projectName: payload.projectName,
          description: payload.description,
          unscheduled,
          priority: payload.priority,
          dueDate: payload.dueDate,
          subtasks: payload.subtasks,
        },
      }

      if (!unscheduled) setSelectedDate(nextStart)

      if (isNew) {
        setEvents((current) => [...current, nextEvent])
        if (!(await actions.createFromDialog(payload, nextEvent.id))) {
          setEvents((current) =>
            current.filter((event) => event.id !== nextEvent.id)
          )
        }
        return
      }

      if (!previous) return
      const rollback = patchEvent(previous, nextEvent)
      if (!(await actions.saveFromDialog(payload))) rollback()
    },
    [actions, events, patchEvent]
  )

  const getDayClassName = useCallback(
    (day: Date) =>
      isSameDay(day, selectedDate)
        ? "bg-accent/45 ring-1 ring-inset ring-ring/40"
        : undefined,
    [selectedDate]
  )

  const gridEvents = useMemo(() => placeTaskEvents(events), [events])
  const selectedDayTasks = useMemo(
    () => getTaskEventsForDay(gridEvents, selectedDate),
    [gridEvents, selectedDate]
  )
  // 마감일이 있으면 달력에 놓이므로 '날짜 없음'에 넣지 않는다.
  const unscheduledTasks = useMemo(
    () =>
      sortTaskEvents(
        events.filter(
          (event) => event.data?.unscheduled && !event.data.dueDate
        )
      ),
    [events]
  )

  // 선택한 날의 작업은 아래 목록에 있으므로 '지난 일'에서는 뺀다.
  const overdueTasks = useMemo(() => {
    if (!today) return []
    const todayDate = parseDateKey(today)
    const shownIds = new Set(selectedDayTasks.map((event) => event.id))
    return sortTaskEvents(
      gridEvents
        .filter(
          (event) =>
            !shownIds.has(event.id) &&
            isTaskOverdue(getTaskDates(event), todayDate)
        )
        .sort((a, b) => a.start.getTime() - b.start.getTime())
    )
  }, [gridEvents, selectedDayTasks, today])

  // 달력에는 일부를 자리만 옮겨 넘기므로, 예정일 없는 작업은 원본을 지킨다.
  const handleCalendarEventsChange = useCallback(
    (next: CalendarEvent<CalendarTaskData>[]) => {
      setEvents((current) => [
        ...next.filter((event) => !event.data?.unscheduled),
        ...current.filter((event) => event.data?.unscheduled),
      ])
    },
    []
  )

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

  /** date가 null이면 날짜 없음으로 옮긴다. 선택한 날짜는 바꾸지 않는다. */
  const handleRescheduleTask = useCallback(
    async (taskId: string, date: Date | null) => {
      const event = events.find((item) => item.id === taskId)
      if (!event) return

      const start = date ? startOfDay(date) : event.start
      const rollback = patchEvent(event, {
        ...event,
        start,
        end: addDays(start, 1),
        data: {
          ...event.data,
          status: event.data?.status ?? "todo",
          unscheduled: date === null,
        },
      })
      const moved = await actions.moveTask(
        { id: taskId, title: event.title },
        date && start
      )
      if (!moved) rollback()
      return moved
    },
    [actions, events, patchEvent]
  )

  const handleMoveTask = useCallback(
    async (taskId: string, targetDate: Date) => {
      const nextStart = startOfDay(targetDate)
      const targetEvent = events.find((event) => event.id === taskId)
      if (!targetEvent) return
      // 지금 놓인 칸에 다시 놓으면 옮기지 않는다.
      const { scheduledDate, dueDate } = getTaskDates(targetEvent)
      if ((scheduledDate ?? dueDate) === formatDateKey(nextStart)) return

      const previousSelectedDate = selectedDate
      setSelectedDate(nextStart)
      if ((await handleRescheduleTask(taskId, nextStart)) === false) {
        setSelectedDate(previousSelectedDate)
      }
    },
    [events, handleRescheduleTask, selectedDate]
  )

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      const index = events.findIndex((event) => event.id === taskId)
      const event = events[index]
      if (!event) return

      setEvents((current) => current.filter((item) => item.id !== taskId))
      const removed = await actions.removeTask({
        id: taskId,
        title: event.title,
      })
      if (!removed) {
        setEvents((current) => current.toSpliced(index, 0, event))
      }
    },
    [actions, events]
  )

  const handleSubtaskStatusChange = useCallback(
    (
      taskId: string,
      subtaskId: string,
      subtaskTitle: string,
      nextStatus: TaskStatus
    ) =>
      changeStatus(
        taskId,
        subtaskId,
        nextStatus,
        `하위 작업 상태를 '${TASK_STATUS_LABEL[nextStatus]}'(으)로 변경했습니다`,
        subtaskTitle
      ),
    [changeStatus]
  )

  const handleDeleteSubtask = useCallback(
    async (taskId: string, subtask: SubtaskItem) => {
      const event = events.find((item) => item.id === taskId)
      if (!event) return

      const tree = {
        id: taskId,
        status: event.data?.status ?? "todo",
        subtasks: event.data?.subtasks ?? [],
      }
      const next = withoutSubtask(tree, subtask.id)
      const rollback = patchEvent(event, {
        ...event,
        data: {
          ...event.data,
          status: next.status,
          subtasks: next.subtasks,
        },
      })
      if (!(await actions.removeSubtask(tree, subtask))) rollback()
    },
    [actions, events, patchEvent]
  )

  /** 날짜를 두 번 누르면 그 날짜의 새 작업 창을 연다. */
  const handleNewTask = useCallback((date: Date) => {
    setSelectedDate(startOfDay(date))
    requestNewTask()
  }, [])

  const calendarActions = useMemo(
    () => ({
      onStatusChange: handleStatusChange,
      onSubtaskStatusChange: handleSubtaskStatusChange,
      onOpenTaskDetail: setEditingTaskId,
      onMoveTask: handleMoveTask,
      onRescheduleTask: handleRescheduleTask,
      onDeleteTask: handleDeleteTask,
      onDeleteSubtask: handleDeleteSubtask,
      onNewTask: handleNewTask,
    }),
    [
      handleDeleteSubtask,
      handleDeleteTask,
      handleMoveTask,
      handleNewTask,
      handleRescheduleTask,
      handleStatusChange,
      handleSubtaskStatusChange,
    ]
  )

  const renderListTask = (
    task: CalendarEvent<CalendarTaskData>,
    showDate = false
  ) => {
    const { scheduledDate } = getTaskDates(task)

    return (
      <TaskContextMenu
        key={task.id}
        className="shrink-0"
        scheduledDate={scheduledDate}
        onOpen={() => setEditingTaskId(task.id)}
        onMove={(date) => handleRescheduleTask(task.id, date)}
        onDelete={() => handleDeleteTask(task.id)}
      >
        <TaskCard
          title={task.title}
          status={task.data?.status ?? "todo"}
          projectName={task.data?.projectName}
          scheduledDate={showDate ? scheduledDate : undefined}
          dueDate={task.data?.dueDate}
          showLateDue={showDate}
          priority={task.data?.priority}
          subtasks={task.data?.subtasks}
          onStatusChange={(nextStatus) =>
            handleStatusChange(task.id, task.title, nextStatus)
          }
          onClick={() => setEditingTaskId(task.id)}
        />
      </TaskContextMenu>
    )
  }

  const visible = (tasks: CalendarEvent<CalendarTaskData>[]) =>
    hideDone ? tasks.filter((task) => task.data?.status !== "done") : tasks
  const visibleDayTasks = visible(selectedDayTasks)
  const visibleUnscheduledTasks = visible(unscheduledTasks)
  const hiddenCount =
    selectedDayTasks.length -
    visibleDayTasks.length +
    (unscheduledTasks.length - visibleUnscheduledTasks.length)

  const dayHeading = (
    <div
      className={cn(
        "flex shrink-0 items-center justify-between gap-2 px-1",
        overdueTasks.length > 0 && "pt-2"
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
          {format(selectedDate, "yyyy년 M월 d일 (EEE)", { locale: ko })}
        </h2>
        <Badge variant="outline">{selectedDayTasks.length}</Badge>
      </div>
      <div className="flex min-h-7 shrink-0 items-center gap-2">
        {selectedDayTasks.length > 0 ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            완료 {completedCount} / {selectedDayTasks.length}
          </span>
        ) : null}
        {/* 아래 목록과 달력 칸의 완료한 작업을 함께 숨긴다. */}
        <HideDoneToggle
          tasks={events.map((event) => ({
            status: event.data?.status,
            subtasks: event.data?.subtasks,
          }))}
        />
      </div>
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden bg-background px-6 py-5">
      <Card className="flex min-h-0 w-full flex-[3] flex-col overflow-hidden border border-border bg-card/90 py-0 shadow-xl ring-0 backdrop-blur-md">
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          <TodoCalendarActionsProvider value={calendarActions}>
            <EventCalendar<CalendarTaskData>
              events={gridEvents}
              onEventsChange={handleCalendarEventsChange}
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
        {selectedDayTasks.length === 0 &&
        overdueTasks.length === 0 &&
        unscheduledTasks.length === 0 ? (
          <>
            {dayHeading}
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <Empty className="max-w-sm border border-border/60 bg-card/30">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarCheck2Icon aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>예정된 할 일이 없습니다</EmptyTitle>
                  <EmptyDescription>
                    다른 날짜를 선택하거나 할 일을 이 날짜로 옮겨 관리할 수
                    있어요.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          </>
        ) : (
          <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
            <div className="flex flex-col gap-2 pb-2">
              {overdueTasks.length > 0 ? (
                <>
                  <div className="flex items-center gap-2 px-1">
                    <h3 className="text-sm font-semibold tracking-tight text-destructive">
                      지난 일
                    </h3>
                    <Badge variant="outline">{overdueTasks.length}</Badge>
                  </div>
                  {overdueTasks.map((task) => renderListTask(task, true))}
                </>
              ) : null}
              {dayHeading}
              {visibleDayTasks.map((task) => renderListTask(task))}
              {visibleUnscheduledTasks.length > 0 ? (
                <>
                  <div className="flex items-center gap-2 px-1 pt-2">
                    <h3 className="text-sm font-semibold tracking-tight text-foreground">
                      날짜 없음
                    </h3>
                    <Badge variant="outline">
                      {visibleUnscheduledTasks.length}
                    </Badge>
                  </div>
                  {visibleUnscheduledTasks.map((task) => renderListTask(task))}
                </>
              ) : null}
              {hiddenCount > 0 ? (
                <p className="px-1 text-xs text-muted-foreground">
                  완료한 작업 {hiddenCount}개 숨김
                </p>
              ) : null}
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
