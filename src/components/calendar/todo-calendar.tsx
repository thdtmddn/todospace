"use client"

import {
  Suspense,
  useCallback,
  type CSSProperties,
} from "react"
import {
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

import { getTaskDates } from "@/components/calendar/calendar-day"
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
import { TaskDetailDialog } from "@/components/task-detail-dialog"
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
import { useCalendarTasks } from "@/hooks/use-calendar-tasks"
import { useHideDone } from "@/hooks/use-hide-done"
import { countSubtasks } from "@/lib/subtasks"
import {
  TASK_STATUS_LABEL,
  type CalendarTaskData,
  type TaskRecord,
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
  const [hideDone] = useHideDone()
  const {
    events,
    gridEvents,
    selectedDate,
    setSelectedDate,
    dayTasks: selectedDayTasks,
    overdueTasks,
    unscheduledTasks,
    completedCount,
    actions: calendarActions,
    changeEvents: handleCalendarEventsChange,
    dialogTask,
    openTask,
    closeDialog,
    saveDialog: handleSaveTaskDetail,
  } = useCalendarTasks(initialTasks)
  const {
    onStatusChange: handleStatusChange,
    onRescheduleTask: handleRescheduleTask,
    onDeleteTask: handleDeleteTask,
  } = calendarActions

  const handleSlotClick = useCallback(
    (slot: EventCalendarSlotInfo) => {
      setSelectedDate(startOfDay(slot.date))
    },
    [setSelectedDate]
  )

  const handleEventClick = useCallback(
    (occurrence: EventCalendarOccurrence<CalendarTaskData>) => {
      setSelectedDate(startOfDay(occurrence.start))
      openTask(occurrence.event.id)
    },
    [openTask, setSelectedDate]
  )

  const getDayClassName = useCallback(
    (day: Date) =>
      isSameDay(day, selectedDate)
        ? "bg-accent/45 ring-1 ring-inset ring-ring/40"
        : undefined,
    [selectedDate]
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
        onOpen={() => openTask(task.id)}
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
          onClick={() => openTask(task.id)}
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
          if (!open) closeDialog()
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
