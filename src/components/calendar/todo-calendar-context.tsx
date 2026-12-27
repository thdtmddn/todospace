"use client"

import { createContext, useContext } from "react"

import type { SubtaskItem, TaskStatus } from "@/types/calendar"

interface TodoCalendarActions {
  onStatusChange: (
    taskId: string,
    title: string,
    nextStatus: TaskStatus
  ) => void
  onSubtaskStatusChange: (
    taskId: string,
    subtaskId: string,
    subtaskTitle: string,
    nextStatus: TaskStatus
  ) => void
  onOpenTaskDetail: (taskId: string) => void
  /** 끌어 옮기기. 옮긴 날짜가 선택된다. */
  onMoveTask: (taskId: string, targetDate: Date) => void
  /** 우클릭 메뉴의 이동. 선택한 날짜는 그대로다. null이면 날짜 없음. */
  onRescheduleTask: (taskId: string, date: Date | null) => void
  onDeleteTask: (taskId: string) => void
  onDeleteSubtask: (taskId: string, subtask: SubtaskItem) => void
  onNewTask: (date: Date) => void
}

const TodoCalendarActionsContext = createContext<TodoCalendarActions | null>(
  null
)

export function TodoCalendarActionsProvider({
  value,
  children,
}: {
  value: TodoCalendarActions
  children: React.ReactNode
}) {
  return (
    <TodoCalendarActionsContext.Provider value={value}>
      {children}
    </TodoCalendarActionsContext.Provider>
  )
}

export function useTodoCalendarActions(): TodoCalendarActions {
  const ctx = useContext(TodoCalendarActionsContext)
  if (!ctx) {
    throw new Error(
      "useTodoCalendarActions must be used within TodoCalendarActionsProvider"
    )
  }
  return ctx
}
