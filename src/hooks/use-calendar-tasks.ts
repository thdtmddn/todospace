"use client"

import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import { addDays, startOfDay } from "date-fns"
import { toast } from "sonner"

import {
  getTaskDates,
  getTaskEventsForDay,
  placeTaskEvents,
  sortTaskEvents,
} from "@/components/calendar/calendar-day"
import type { useTodoCalendarActions } from "@/components/calendar/todo-calendar-context"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import {
  findSubtask,
  useTaskActions,
  withoutSubtask,
} from "@/hooks/use-task-actions"
import type { TaskDetailSavePayload } from "@/hooks/use-task-detail-form"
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
import { applyStatusChange } from "@/lib/subtasks"
import { isTaskOverdue } from "@/lib/task-lists"
import {
  TASK_STATUS_LABEL,
  type CalendarTaskData,
  type SubtaskItem,
  type TaskRecord,
  type TaskStatus,
} from "@/types/calendar"

type TodoCalendarActions = ReturnType<typeof useTodoCalendarActions>

/** 캘린더의 작업 상태와 동작. PC와 모바일 캘린더가 함께 쓴다. */
export function useCalendarTasks(initialTasks: TaskRecord[]) {
  const actions = useTaskActions()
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
  const openTask = useCallback((id: string) => setEditingTaskId(id), [])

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
        {
          id: taskId,
          title: event.title,
          scheduledDate: getTaskDates(event).scheduledDate,
        },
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

  const calendarActions: TodoCalendarActions = useMemo(
    () => ({
      onStatusChange: handleStatusChange,
      onSubtaskStatusChange: handleSubtaskStatusChange,
      onOpenTaskDetail: openTask,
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
      openTask,
    ]
  )

  /** 완료/미완료를 뒤집는다. 완료하면 '되돌리기' 알림만 띄운다. */
  const completeTask = useCallback(
    async (taskId: string, targetId: string) => {
      const event = events.find((item) => item.id === taskId)
      if (!event) return
      const tree = {
        id: taskId,
        status: event.data?.status ?? "todo",
        subtasks: event.data?.subtasks ?? [],
      }
      const target =
        targetId === taskId
          ? { title: event.title, status: tree.status }
          : findSubtask(tree.subtasks, targetId)
      if (!target) return
      const completing = target.status !== "done"
      const next = applyStatusChange(
        tree,
        targetId,
        completing ? "done" : "todo"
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
      const undo = completing ? { tree, title: target.title } : undefined
      if (!(await actions.changeStatus(next.changes, undo))) rollback()
    },
    [actions, events, patchEvent]
  )

  const closeDialog = useCallback(() => {
    setEditingTaskId(null)
    clearNewTaskRequest()
  }, [])

  return {
    events,
    gridEvents,
    selectedDate,
    setSelectedDate,
    today,
    dayTasks: selectedDayTasks,
    overdueTasks,
    unscheduledTasks,
    completedCount,
    actions: calendarActions,
    completeTask,
    changeEvents: handleCalendarEventsChange,
    dialogTask,
    openTask,
    closeDialog,
    saveDialog: handleSaveTaskDetail,
  }
}
