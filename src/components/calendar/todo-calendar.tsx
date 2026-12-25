"use client"

import { Suspense, useCallback, useState } from "react"
import { ko } from "date-fns/locale"
import { cn } from "cn"
import { toast } from "sonner"

import {
  EventCalendar,
  type EventCalendarRenderEventProps,
} from "@/components/reui/event-calendar/event-calendar"
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content"
import type { EventCalendarI18nOverrides } from "@/components/reui/event-calendar/event-calendar-i18n"
import { EventCalendarNav } from "@/components/reui/event-calendar/event-calendar-nav"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { Checkbox } from "@/components/ui/checkbox"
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
    month: "월",
    week: "주",
    day: "일",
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
  event:
    "rounded-md bg-card text-card-foreground inset-ring inset-ring-border hover:bg-accent/70 dark:bg-card dark:hover:bg-accent/70 data-selected:bg-accent data-selected:inset-ring-ring/50 px-1.5 py-1",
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
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="min-h-0 flex-1 w-full rounded-lg" />
    </div>
  )
}

function TodoCalendarInner() {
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

  return (
    <EventCalendar<CalendarTaskData>
      events={events}
      onEventsChange={setEvents}
      defaultView="month"
      views={["month", "week", "day", "agenda"]}
      locale={ko}
      i18n={CALENDAR_I18N}
      scrollMode="contained"
      renderEvent={renderTaskCard}
      renderEventTooltip={renderTaskTooltip}
      eventTooltip={{ side: "top" }}
      classNames={CALENDAR_CLASS_NAMES}
      interactions={{ drag: true, resize: false, selectSlot: false }}
      className="min-h-0 flex-1 w-full"
    >
      <EventCalendarNav />
      <EventCalendarContent />
    </EventCalendar>
  )
}

export function TodoCalendar() {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <TodoCalendarInner />
    </Suspense>
  )
}
