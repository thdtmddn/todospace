"use client"

import { Suspense, useCallback, useMemo, useState, type CSSProperties } from "react"
import { addDays, format, isSameDay, startOfDay } from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"
import { CalendarCheck2Icon } from "lucide-react"
import { toast } from "sonner"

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
import { EventCalendarNav } from "@/components/reui/event-calendar/event-calendar-nav"
import type {
  CalendarEvent,
  EventCalendarOccurrence,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { createInitialCalendarTasks } from "@/lib/calendar-tasks"
import type { CalendarTaskData } from "@/types/calendar"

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

function renderTaskTooltip({
  occurrence,
}: {
  occurrence: { event: CalendarEvent<CalendarTaskData> }
}) {
  const completed = occurrence.event.data?.completed ?? false
  const projectName = occurrence.event.data?.projectName

  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-medium">{occurrence.event.title}</span>
      <span className="text-muted-foreground text-xs">
        {projectName ? `${projectName} · ` : ""}
        {completed ? "완료" : "진행 중"}
      </span>
    </div>
  )
}

function CalendarSkeleton() {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-5 px-6 py-5">
      <Skeleton className="min-h-0 flex-[3] w-full rounded-xl" />
      <Skeleton className="min-h-0 flex-[2] w-full rounded-xl" />
    </div>
  )
}

function TodoCalendarInner() {
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    startOfDay(new Date())
  )
  const [events, setEvents] = useState<CalendarEvent<CalendarTaskData>[]>(() =>
    createInitialCalendarTasks(new Date())
  )

  const handleToggleTask = useCallback(
    (taskId: string, title: string, currentlyCompleted: boolean) => {
      const nextCompleted = !currentlyCompleted

      setEvents((current) =>
        current.map((event) =>
          event.id === taskId
            ? {
                ...event,
                data: {
                  ...event.data,
                  completed: nextCompleted,
                },
              }
            : event
        )
      )

      toast(
        nextCompleted ? "할 일을 완료했습니다" : "할 일 완료를 취소했습니다",
        {
          description: title,
        }
      )
    },
    []
  )

  const handleSlotClick = useCallback((slot: EventCalendarSlotInfo) => {
    setSelectedDate(startOfDay(slot.date))
  }, [])

  const handleEventClick = useCallback(
    (occurrence: EventCalendarOccurrence<CalendarTaskData>) => {
      setSelectedDate(startOfDay(occurrence.start))
    },
    []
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
    () => selectedDayTasks.filter((task) => task.data?.completed).length,
    [selectedDayTasks]
  )

  const renderTaskCard = useCallback(
    ({ occurrence }: EventCalendarRenderEventProps<CalendarTaskData>) => {
      const completed = occurrence.event.data?.completed ?? false

      return (
        <span className="flex w-full min-w-0 items-center gap-1.5">
          <span
            className="flex shrink-0 items-center"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <Checkbox
              checked={completed}
              onCheckedChange={() =>
                handleToggleTask(
                  occurrence.event.id,
                  occurrence.event.title,
                  completed
                )
              }
              aria-label={`${occurrence.event.title} 완료 체크`}
              className="size-3.5 rounded-[3px] after:-inset-1"
            />
          </span>
          <span
            className={cn(
              "truncate text-xs font-medium",
              completed && "text-muted-foreground line-through"
            )}
          >
            {occurrence.event.title}
          </span>
        </span>
      )
    },
    [handleToggleTask]
  )

  const calendarActions = useMemo(
    () => ({ onToggleTask: handleToggleTask }),
    [handleToggleTask]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden bg-background px-6 py-5">
      <Card className="flex min-h-0 w-full flex-[3] flex-col overflow-hidden bg-card/90 py-0 shadow-xl backdrop-blur-md">
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          <TodoCalendarActionsProvider value={calendarActions}>
            <EventCalendar<CalendarTaskData>
              events={events}
              onEventsChange={setEvents}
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
              <EventCalendarNav />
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
                const completed = task.data?.completed ?? false
                return (
                  <Card key={task.id} size="sm">
                    <CardContent>
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={completed}
                          onCheckedChange={() =>
                            handleToggleTask(task.id, task.title, completed)
                          }
                          aria-label={`${task.title} 완료 체크`}
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className={cn(
                              "truncate text-sm font-medium text-foreground",
                              completed && "text-muted-foreground line-through"
                            )}
                          >
                            {task.title}
                          </span>
                          {task.data?.projectName ? (
                            <span className="truncate text-xs text-muted-foreground">
                              {task.data.projectName}
                            </span>
                          ) : null}
                        </div>
                        <Badge
                          variant={completed ? "success-light" : "outline"}
                        >
                          {completed ? "완료" : "진행 중"}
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
    </div>
  )
}

export function TodoCalendar() {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <TodoCalendarInner />
    </Suspense>
  )
}
