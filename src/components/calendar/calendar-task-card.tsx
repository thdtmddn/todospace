"use client"

import { getTaskDates } from "@/components/calendar/calendar-day"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskCard } from "@/components/task-card"
import { DraggableTask } from "@/components/tasks/draggable-task"
import { TaskContextMenu } from "@/components/tasks/task-context-menu"
import type { CalendarTaskData, TaskStatus } from "@/types/calendar"

interface CalendarTaskCardProps {
  task: CalendarEvent<CalendarTaskData>
  /** 여러 날짜가 섞인 목록(지난 일)에서 날짜를 함께 보여 준다. */
  showDate?: boolean
  /** 달력으로 끌 수 있게 한다. */
  draggable?: boolean
  onOpen: (taskId: string) => void
  onStatusChange: (
    taskId: string,
    title: string,
    nextStatus: TaskStatus
  ) => void
  onMove: (taskId: string, date: Date | null) => void
  onDelete: (taskId: string) => void
}

/** 달력 옆 목록의 작업 카드와 우클릭 메뉴 */
export function CalendarTaskCard({
  task,
  showDate = false,
  draggable = false,
  onOpen,
  onStatusChange,
  onMove,
  onDelete,
}: CalendarTaskCardProps) {
  const { scheduledDate } = getTaskDates(task)

  const card = (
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
        onStatusChange(task.id, task.title, nextStatus)
      }
      onClick={() => onOpen(task.id)}
    />
  )

  return (
    <TaskContextMenu
      className="shrink-0"
      scheduledDate={scheduledDate}
      onOpen={() => onOpen(task.id)}
      onMove={(date) => onMove(task.id, date)}
      onDelete={() => onDelete(task.id)}
    >
      {draggable ? (
        <DraggableTask task={{ id: task.id, scheduledDate }}>
          {card}
        </DraggableTask>
      ) : (
        card
      )}
    </TaskContextMenu>
  )
}
