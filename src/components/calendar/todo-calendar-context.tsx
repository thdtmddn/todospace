"use client"

import { createContext, useContext } from "react"

import type { TaskStatus } from "@/types/calendar"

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
  onMoveTask: (taskId: string, targetDate: Date) => void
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
