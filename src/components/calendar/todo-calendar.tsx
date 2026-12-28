"use client"

import {
  Suspense,
  useCallback,
} from "react"
import { format, isSameDay, startOfDay } from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"

import {
  CALENDAR_CLASS_NAMES,
  CALENDAR_I18N,
  CALENDAR_STYLE,
} from "@/components/calendar/calendar-config"
import { CalendarListHeading } from "@/components/calendar/calendar-list-heading"
import { CalendarTaskCard } from "@/components/calendar/calendar-task-card"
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
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { HideDoneToggle } from "@/components/tasks/hide-done-toggle"
import { QuickAddInput } from "@/components/tasks/quick-add-input"
import { Card, CardContent } from "@/components/ui/card"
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
    <div className="flex min-h-0 w-full flex-1 flex-col gap-5 px-6 py-5 xl:flex-row">
      <Skeleton className="min-h-0 flex-[3] w-full rounded-xl" />
      <Skeleton className="min-h-0 flex-[2] w-full xl:w-80 xl:flex-none rounded-xl" />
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
  ) => (
    <CalendarTaskCard
      key={task.id}
      task={task}
      showDate={showDate}
      onOpen={openTask}
      onStatusChange={handleStatusChange}
      onMove={handleRescheduleTask}
      onDelete={handleDeleteTask}
    />
  )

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
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden bg-background px-6 py-5 xl:flex-row">
      <Card className="flex min-h-0 w-full min-w-0 flex-[3] flex-col overflow-hidden border border-border bg-card/90 py-0 shadow-xl ring-0 backdrop-blur-md">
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
        // 넓은 화면에서는 달력 오른쪽에 두어 화면 높이를 모두 쓴다.
        className="flex min-h-0 w-full flex-[2] flex-col gap-3 overflow-hidden xl:w-80 xl:flex-none"
      >
        <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
          <div className="flex flex-col gap-2 pb-2">
            {overdueTasks.length > 0 ? (
              <>
                <CalendarListHeading
                  title="지난 일"
                  count={overdueTasks.length}
                  destructive
                />
                {overdueTasks.map((task) => renderListTask(task, true))}
              </>
            ) : null}
            {dayHeading}
            {visibleDayTasks.map((task) => renderListTask(task))}
            <QuickAddInput
              compact
              defaultDate={selectedDate}
              placeholder={`${format(selectedDate, "M월 d일")}에 할 일 추가`}
            />
            {visibleUnscheduledTasks.length > 0 ? (
              <>
                <CalendarListHeading
                  title="날짜 없음"
                  count={visibleUnscheduledTasks.length}
                  className="pt-2"
                />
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
