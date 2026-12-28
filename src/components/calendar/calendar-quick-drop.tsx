"use client"

import { useState } from "react"
import { startOfDay } from "date-fns"
import { cn } from "cn"

import { getMoveTargets } from "@/components/tasks/task-context-menu"
import { formatDateKey } from "@/lib/date-key"

type MoveTarget = ReturnType<typeof getMoveTargets>[number]

function DropCell({
  target: { label, icon: Icon },
  disabled,
  onDrop,
}: {
  target: MoveTarget
  disabled: boolean
  onDrop: (taskId: string) => void
}) {
  const [over, setOver] = useState(false)

  // preventDefault를 하지 않으면 놓을 수 없는 칸이 된다.
  const handleDragOver = (event: React.DragEvent) => {
    if (disabled) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    setOver(true)
  }

  return (
    <div
      aria-disabled={disabled || undefined}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOver(false)
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        const taskId = event.dataTransfer.getData("text/plain")
        if (taskId) onDrop(taskId)
      }}
      className={cn(
        "flex min-w-0 items-center justify-center gap-1.5 rounded-lg border-2 border-dashed text-xs font-medium whitespace-nowrap transition-colors",
        over ? "border-primary bg-accent" : "border-primary/50",
        disabled && "border-border text-muted-foreground opacity-50"
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {label}
    </div>
  )
}

/** 작업을 끄는 동안 패널 머리글 자리에 보이는 날짜 바로 놓기 */
export function CalendarQuickDrop({
  scheduledDate,
  onReschedule,
}: {
  /** 끌고 있는 작업의 예정일. 같은 날짜의 칸에는 놓을 수 없다. */
  scheduledDate: string | null
  onReschedule: (taskId: string, date: Date | null) => void
}) {
  return (
    <div className="grid h-full grid-cols-4 gap-1.5">
      {getMoveTargets(startOfDay(new Date())).map((target) => (
        <DropCell
          key={target.label}
          target={target}
          disabled={
            (target.date && formatDateKey(target.date)) === scheduledDate
          }
          onDrop={(taskId) => onReschedule(taskId, target.date)}
        />
      ))}
    </div>
  )
}
