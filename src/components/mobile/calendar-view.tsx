"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { format, startOfDay } from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { getTaskDates } from "@/components/calendar/calendar-day"
import { CalendarGrid } from "@/components/mobile/calendar-grid"
import { HideDoneButton } from "@/components/mobile/hide-done-button"
import { TaskRowTree } from "@/components/mobile/mobile-task-list"
import { SectionHeader } from "@/components/mobile/section-header"
import { TaskActionSheet } from "@/components/mobile/task-action-sheet"
import { TaskDetailSheet } from "@/components/mobile/task-detail-sheet"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useCalendarTasks } from "@/hooks/use-calendar-tasks"
import { useHideDone } from "@/hooks/use-hide-done"
import { findSubtask } from "@/hooks/use-task-actions"
import { useToday } from "@/hooks/use-today"
import {
  formatWeekTitle,
  shiftAnchor,
  type CalendarSpan,
} from "@/lib/calendar-grid"
import type { CalendarTaskData, TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

type TaskEvent = CalendarEvent<CalendarTaskData>

interface CalendarViewProps {
  initialTasks: TaskRecord[]
  initialProjects: ProjectItem[]
}

const SPAN_OPTIONS: { value: CalendarSpan; label: string }[] = [
  { value: "month", label: "월간" },
  { value: "week", label: "주간" },
]

export function CalendarViewSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-4 py-3">
      <Skeleton className="h-8 w-full shrink-0" />
      <Skeleton className="h-64 w-full shrink-0" />
      <Skeleton className="min-h-0 w-full flex-1" />
    </div>
  )
}

/**
 * 서버는 오늘을 모른다. 브라우저에서 알게 된 뒤에 그려야
 * 선택한 날짜가 hydration에서 어긋나지 않는다.
 */
export function CalendarView(props: CalendarViewProps) {
  const today = useToday()
  if (!today) return <CalendarViewSkeleton />
  return <CalendarViewContent {...props} today={today} />
}

function CalendarViewContent({
  initialTasks,
  initialProjects,
  today,
}: CalendarViewProps & { today: string }) {
  const {
    events,
    gridEvents,
    selectedDate,
    setSelectedDate,
    dayTasks,
    overdueTasks,
    unscheduledTasks,
    completedCount,
    actions,
    completeTask,
    dialogTask,
    openTask,
    closeDialog,
    saveDialog,
  } = useCalendarTasks(initialTasks)
  const [hideDone] = useHideDone()
  const [span, setSpan] = useState<CalendarSpan>("month")
  const listRef = useRef<HTMLDivElement>(null)
  const daySectionRef = useRef<HTMLElement>(null)
  const scrollToDayRef = useRef(false)

  // 고른 날의 줄이 그려진 뒤에 그 제목을 목록 맨 위로 올린다.
  useLayoutEffect(() => {
    if (!scrollToDayRef.current) return
    scrollToDayRef.current = false
    const list = listRef.current
    const section = daySectionRef.current
    if (list && section) list.scrollTop = section.offsetTop
  })

  // id로 기억해야 저장 중인 변경이 반영된 작업을 다시 찾는다.
  const [menu, setMenu] = useState<{
    taskId: string
    subtaskId?: string
  } | null>(null)
  const menuTask = menu
    ? events.find((event) => event.id === menu.taskId)
    : undefined
  const menuSubtask =
    menuTask && menu?.subtaskId
      ? findSubtask(menuTask.data?.subtasks ?? [], menu.subtaskId)
      : undefined
  const menuTarget = !menuTask
    ? null
    : menu?.subtaskId
      ? menuSubtask
        ? { title: menuSubtask.title, kind: "subtask" as const }
        : null
      : {
          title: menuTask.title,
          kind: "task" as const,
          scheduledDate: getTaskDates(menuTask).scheduledDate,
        }

  const selectDate = (date: Date) => {
    scrollToDayRef.current = true
    setSelectedDate(startOfDay(date))
  }
  const step = (direction: 1 | -1) =>
    selectDate(shiftAnchor(selectedDate, span, direction))

  const visible = (tasks: TaskEvent[]) =>
    hideDone ? tasks.filter((task) => task.data?.status !== "done") : tasks
  const visibleDayTasks = visible(dayTasks)
  const visibleUnscheduledTasks = visible(unscheduledTasks)
  const hiddenCount =
    dayTasks.length -
    visibleDayTasks.length +
    (unscheduledTasks.length - visibleUnscheduledTasks.length)
  const isEmpty =
    dayTasks.length === 0 &&
    overdueTasks.length === 0 &&
    unscheduledTasks.length === 0

  const renderRows = (tasks: TaskEvent[], overdue = false) => (
    <ul className="flex flex-col">
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskRowTree
            task={{
              id: task.id,
              title: task.title,
              status: task.data?.status ?? "todo",
              projectName: task.data?.projectName,
              scheduledDate: getTaskDates(task).scheduledDate,
              dueDate: task.data?.dueDate,
              priority: task.data?.priority,
              subtasks: task.data?.subtasks ?? [],
            }}
            hideDone={hideDone}
            showProject
            showDate={overdue}
            showLateDue={overdue}
            onOpen={() => openTask(task.id)}
            onMenu={(subtask) =>
              setMenu({ taskId: task.id, subtaskId: subtask?.id })
            }
            onStatusChange={(targetId, status) => {
              if (targetId === task.id) {
                actions.onStatusChange(task.id, task.title, status)
                return
              }
              const subtask = findSubtask(task.data?.subtasks ?? [], targetId)
              if (!subtask) return
              actions.onSubtaskStatusChange(
                task.id,
                targetId,
                subtask.title,
                status
              )
            }}
            onComplete={(targetId) => completeTask(task.id, targetId)}
          />
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden short:flex-row">
      {/* 눕히면 달력은 왼쪽, 목록은 오른쪽 */}
      <div className="shrink-0 short:w-1/2 short:overflow-y-auto short:border-r short:border-border">
        <div className="flex h-11 shrink-0 items-center pr-2 pl-4 short:pl-2">
          <h2
            aria-live="polite"
            className={cn(
              "min-w-0 flex-1 font-semibold tabular-nums",
              span === "month"
                ? "truncate text-base short:text-sm"
                : // 긴 주간 제목은 ' - '에서 두 줄이 된다.
                  "flex flex-wrap gap-x-1 text-[13px] leading-4"
            )}
          >
            {span === "month"
              ? format(selectedDate, "yyyy년 M월")
              : formatWeekTitle(selectedDate).map((part) => (
                  <span key={part} className="whitespace-nowrap">
                    {part}
                  </span>
                ))}
          </h2>
          <Button
            type="button"
            variant="ghost"
            className="h-11 w-10 short:w-9"
            aria-label="이전"
            onClick={() => step(-1)}
          >
            <ChevronLeftIcon className="size-5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11 w-10 short:w-9"
            aria-label="다음"
            onClick={() => step(1)}
          >
            <ChevronRightIcon className="size-5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11 min-w-11 px-2 text-[13px]"
            onClick={() => selectDate(new Date())}
          >
            오늘
          </Button>
          <div
            role="group"
            aria-label="캘린더 보기 전환"
            className="ml-1 flex shrink-0 rounded-lg bg-muted p-0.5"
          >
            {SPAN_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={span === option.value}
                onClick={() => setSpan(option.value)}
                className={cn(
                  "relative h-7 w-11 rounded-md text-xs font-medium outline-none transition-colors after:absolute after:inset-x-0 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                  span === option.value
                    ? "bg-background text-foreground shadow-sm dark:bg-input"
                    : "text-muted-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <CalendarGrid
          span={span}
          selectedDate={selectedDate}
          today={today}
          events={gridEvents}
          hideDone={hideDone}
          onSelect={selectDate}
          onStep={step}
        />
      </div>

      <div
        ref={listRef}
        className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain pb-4"
      >
        {overdueTasks.length > 0 ? (
          <section aria-label="지난 일">
            <SectionHeader
              title="지난 일"
              count={overdueTasks.length}
              tone="destructive"
            />
            {renderRows(overdueTasks, true)}
          </section>
        ) : null}
        {/* 아래가 짧아도 고른 날을 맨 위로 올릴 수 있게 한다. */}
        <div className={cn(overdueTasks.length > 0 && "min-h-full")}>
          <section ref={daySectionRef} aria-label="선택한 날짜의 할 일">
            <SectionHeader
              title={format(selectedDate, "M월 d일 (EEE)", { locale: ko })}
              count={dayTasks.length}
              action={
                <>
                  {dayTasks.length > 0 ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      완료 {completedCount} / {dayTasks.length}
                    </span>
                  ) : null}
                  {/* 목록과 달력의 완료한 작업을 함께 숨긴다. */}
                  <HideDoneButton
                    tasks={events.map((event) => ({
                      status: event.data?.status,
                      subtasks: event.data?.subtasks,
                    }))}
                  />
                </>
              }
            />
            {renderRows(visibleDayTasks)}
            {isEmpty ? (
              <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
                예정된 할 일이 없습니다
              </p>
            ) : null}
          </section>
          {visibleUnscheduledTasks.length > 0 ? (
            <section aria-label="날짜 없음">
              <SectionHeader
                title="날짜 없음"
                count={visibleUnscheduledTasks.length}
              />
              {renderRows(visibleUnscheduledTasks)}
            </section>
          ) : null}
          {hiddenCount > 0 ? (
            <p className="px-4 py-2 text-xs text-muted-foreground">
              완료한 작업 {hiddenCount}개 숨김
            </p>
          ) : null}
        </div>
      </div>

      <TaskActionSheet
        target={menuTarget}
        onOpenChange={(open) => {
          if (!open) setMenu(null)
        }}
        onOpen={() => {
          if (menuTask) openTask(menuTask.id)
        }}
        onMove={(date) => {
          if (menuTask) actions.onRescheduleTask(menuTask.id, date)
        }}
        onDelete={() => {
          if (!menuTask) return
          if (menuSubtask) actions.onDeleteSubtask(menuTask.id, menuSubtask)
          else actions.onDeleteTask(menuTask.id)
        }}
      />
      <TaskDetailSheet
        task={dialogTask}
        projects={initialProjects}
        open={dialogTask !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
        onSave={saveDialog}
      />
    </div>
  )
}
