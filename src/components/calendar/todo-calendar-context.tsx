"use client"

import { createContext, useContext } from "react"

interface TodoCalendarActions {
  onToggleTask: (
    taskId: string,
    title: string,
    currentlyCompleted: boolean
  ) => void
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
