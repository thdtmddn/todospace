"use client"

import { format } from "date-fns"
import { ko } from "date-fns/locale"

import {
  CALENDAR_CLASS_NAMES,
  CALENDAR_I18N,
  CALENDAR_STYLE,
} from "@/components/calendar/calendar-config"
import { CalendarListHeading } from "@/components/calendar/calendar-list-heading"
import { CalendarTaskCard } from "@/components/calendar/calendar-task-card"
import { TodoCalendarActionsProvider } from "@/components/calendar/todo-calendar-context"
import { TodoMonthView } from "@/components/calendar/todo-month-view"
import { useDaySelection } from "@/components/calendar/use-day-selection"
import { Badge } from "@/components/reui/badge"
import { EventCalendar } from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import {
  EventCalendarNav,
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
} from "@/components/reui/event-calendar/event-calendar-nav"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskDetailDialog } from "@/components/task-detail-dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SheetTitle } from "@/components/ui/sheet"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useCalendarTasks } from "@/hooks/use-calendar-tasks"
import { useHideDone } from "@/hooks/use-hide-done"
import { NEW_TASK_DRAFT_ID } from "@/lib/calendar-tasks"
import type { CalendarTaskData, TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

const VIEW_COMPONENTS = { month: TodoMonthView }

export function CalendarPanelContent({
  initialTasks,
  initialProjects,
}: {
  initialTasks: TaskRecord[]
  initialProjects: ProjectItem[]
}) {
  const [hideDone] = useHideDone()
  const {
    gridEvents,
    selectedDate,
    setSelectedDate,
    dayTasks,
    overdueTasks,
    unscheduledTasks,
    actions,
    changeEvents,
    dialogTask,
    openTask,
    closeDialog,
    saveDialog,
  } = useCalendarTasks(initialTasks)
  const { onSlotClick, onEventClick, dayClassName } = useDaySelection({
    selectedDate,
    setSelectedDate,
    openTask,
  })
  // 새 작업 요청은 캘린더 탭의 것이라 여기서는 열지 않는다.
  const task = dialogTask?.id === NEW_TASK_DRAFT_ID ? null : dialogTask

  const visible = (tasks: CalendarEvent<CalendarTaskData>[]) =>
    hideDone ? tasks.filter((item) => item.data?.status !== "done") : tasks
  const visibleDayTasks = visible(dayTasks)
  const visibleUnscheduledTasks = visible(unscheduledTasks)
  const hiddenCount =
    dayTasks.length -
    visibleDayTasks.length +
    (unscheduledTasks.length - visibleUnscheduledTasks.length)

  const renderListTask = (
    item: CalendarEvent<CalendarTaskData>,
    showDate = false
  ) => (
    <CalendarTaskCard
      key={item.id}
      task={item}
      showDate={showDate}
      draggable
      onOpen={openTask}
      onStatusChange={actions.onStatusChange}
      onMove={actions.onRescheduleTask}
      onDelete={actions.onDeleteTask}
    />
  )

  return (
    <>
      <div className="flex h-12 shrink-0 items-center border-b px-4">
        <SheetTitle>캘린더</SheetTitle>
      </div>

      <div className="flex min-h-0 flex-[3] flex-col">
        <TodoCalendarActionsProvider value={actions} simple>
          <EventCalendar<CalendarTaskData>
            events={gridEvents}
            onEventsChange={changeEvents}
            defaultDate={selectedDate}
            defaultView="month"
            views={["month"]}
            locale={ko}
            i18n={CALENDAR_I18N}
            scrollMode="contained"
            classNames={CALENDAR_CLASS_NAMES}
            dayClassName={dayClassName}
            onSlotClick={onSlotClick}
            onEventClick={onEventClick}
            interactions={{ drag: true, resize: false, selectSlot: false }}
            style={CALENDAR_STYLE}
            className="min-h-0 w-full flex-1"
          >
            <EventCalendarNav>
              <TooltipProvider delay={600} closeDelay={0} timeout={300}>
                <EventCalendarNavToday />
                <div className="flex items-center">
                  <EventCalendarNavPrev />
                  <EventCalendarNavNext />
                </div>
                <EventCalendarTitle className="ms-3" />
              </TooltipProvider>
            </EventCalendarNav>
            <EventCalendarContent components={VIEW_COMPONENTS} />
          </EventCalendar>
        </TodoCalendarActionsProvider>
      </div>

      <section
        aria-label="선택한 날짜의 할 일"
        className="flex min-h-0 flex-[2] flex-col border-t"
      >
        <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
          <div className="flex flex-col gap-2 p-3">
            {overdueTasks.length > 0 ? (
              <>
                <CalendarListHeading
                  title="지난 일"
                  count={overdueTasks.length}
                  destructive
                />
                {overdueTasks.map((item) => renderListTask(item, true))}
              </>
            ) : null}
            <div className="flex items-center gap-2 px-1">
              <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
                {format(selectedDate, "yyyy년 M월 d일 (EEE)", { locale: ko })}
              </h3>
              <Badge variant="outline">{dayTasks.length}</Badge>
            </div>
            {visibleDayTasks.map((item) => renderListTask(item))}
            {dayTasks.length === 0 ? (
              <p className="px-1 text-xs text-muted-foreground">
                할 일이 없습니다
              </p>
            ) : null}
            {visibleUnscheduledTasks.length > 0 ? (
              <>
                <CalendarListHeading
                  title="날짜 없음"
                  count={visibleUnscheduledTasks.length}
                  className="pt-2"
                />
                {visibleUnscheduledTasks.map((item) => renderListTask(item))}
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
        task={task}
        projects={initialProjects}
        open={task !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
        onSave={saveDialog}
      />
    </>
  )
}
