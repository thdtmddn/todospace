"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  TASK_STATUS_LABEL,
  TASK_STATUS_OPTIONS,
  type TaskStatus,
} from "@/types/calendar"

function TaskStatusGlyph({
  status,
  compact = false,
}: {
  status: TaskStatus
  compact?: boolean
}) {
  const showCheck = status !== "todo"

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center border transition-colors",
        compact ? "size-3.5 rounded-[3px]" : "size-4 rounded-[4px]",
        status === "todo" && "border-input bg-transparent dark:bg-input/30",
        status === "in_progress" &&
          "border-[#93c5fd] bg-[#93c5fd] text-slate-950 dark:border-[#93c5fd]/90 dark:bg-[#93c5fd]/90 dark:text-slate-950",
        status === "in_review" &&
          "border-[#7ee068] bg-[#7ee068] text-emerald-950 dark:border-[#7ee068]/90 dark:bg-[#7ee068]/90 dark:text-emerald-950",
        status === "done" &&
          "border-primary bg-primary text-primary-foreground"
      )}
    >
      {showCheck ? (
        <CheckIcon
          className={cn(compact ? "size-2.5" : "size-3", "stroke-[2.5]")}
        />
      ) : null}
    </span>
  )
}

interface TaskStatusCheckboxProps {
  status: TaskStatus
  taskTitle: string
  onStatusChange: (nextStatus: TaskStatus) => void
  compact?: boolean
}

export function TaskStatusCheckbox({
  status,
  taskTitle,
  onStatusChange,
  compact = false,
}: TaskStatusCheckboxProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        nativeButton={false}
        render={
          <span
            role="button"
            tabIndex={0}
            aria-label={`${taskTitle} 상태 변경 (현재: ${TASK_STATUS_LABEL[status]})`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        }
      >
        <TaskStatusGlyph status={status} compact={compact} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="bottom"
        align="start"
        className="w-auto min-w-32"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <DropdownMenuGroup>
          {TASK_STATUS_OPTIONS.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onClick={() => onStatusChange(option.value)}
              className={cn(
                status === option.value && "bg-accent/60 font-medium"
              )}
            >
              <TaskStatusGlyph status={option.value} />
              <span>{option.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
