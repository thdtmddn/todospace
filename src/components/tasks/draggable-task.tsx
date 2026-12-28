"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { cn } from "cn"

import {
  getTaskDragSnapshot,
  startTaskDrag,
  subscribeTaskDrag,
  type DraggedTask,
} from "@/lib/task-drag"

/** 작업 카드를 달력으로 끌 수 있게 감싼다. 끝내기는 task-drag가 맡는다. */
export function DraggableTask({
  task,
  children,
}: {
  task: DraggedTask
  children: ReactNode
}) {
  const dragging = useSyncExternalStore(
    subscribeTaskDrag,
    () => getTaskDragSnapshot()?.id === task.id,
    () => false
  )

  return (
    <div
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.id)
        event.dataTransfer.effectAllowed = "move"
        startTaskDrag({ id: task.id, scheduledDate: task.scheduledDate })
      }}
      className={cn(dragging && "opacity-45")}
    >
      {children}
    </div>
  )
}
