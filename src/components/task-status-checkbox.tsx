"use client"

import { cn } from "cn"
import { CheckIcon, MinusIcon } from "lucide-react"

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

/** 상태별 색. 체크박스와 상태 배지가 함께 쓴다. */
export const TASK_STATUS_COLOR_CLASS_NAME: Record<TaskStatus, string> = {
  todo: "border-input bg-transparent dark:bg-input/30",
  in_progress:
    "border-[#60a5fa]/50 bg-[#93c5fd]/30 text-[#2563eb]! [&>svg]:text-[#2563eb]! dark:border-[#93c5fd]/45 dark:bg-[#93c5fd]/25 dark:text-[#93c5fd]! dark:[&>svg]:text-[#93c5fd]!",
  in_review:
    "border-[#4ade80]/55 bg-[#7ee068]/30 text-[#15803d]! [&>svg]:text-[#15803d]! dark:border-[#7ee068]/45 dark:bg-[#7ee068]/25 dark:text-[#7ee068]! dark:[&>svg]:text-[#7ee068]!",
  // dark:bg-primary가 없으면 outline 배지의 어두운 배경이 덮어 글자가 안 보인다.
  done: "border-primary bg-primary text-primary-foreground! [&>svg]:text-primary-foreground! dark:bg-primary",
}

function TaskStatusGlyph({
  status,
  compact = false,
  large = false,
  touch = false,
}: {
  status: TaskStatus
  compact?: boolean
  large?: boolean
  touch?: boolean
}) {
  const iconClass = cn(
    compact ? "size-2.5" : large ? "size-4" : touch ? "size-3.5" : "size-3",
    "stroke-[2.5]"
  )

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center border transition-colors",
        compact ? "size-3.5 rounded-[3px]" : "size-4 rounded-[4px]",
        touch && "size-5 rounded-[5px]",
        large && "size-6.5 rounded-full border-2",
        TASK_STATUS_COLOR_CLASS_NAME[status],
        // 밝은 테마와 색이 깔린 줄에서도 빈 칸이 보이게 한다.
        touch && status === "todo" && "border-muted-foreground/50"
      )}
    >
      {status === "done" ? <CheckIcon className={iconClass} /> : null}
      {status === "in_progress" || status === "in_review" ? (
        <MinusIcon className={iconClass} />
      ) : null}
    </span>
  )
}

interface TaskStatusCheckboxProps {
  status: TaskStatus
  taskTitle: string
  onStatusChange: (nextStatus: TaskStatus) => void
  compact?: boolean
  /** 상세설정 창 제목 옆의 큰 원형 모양 */
  large?: boolean
  /** 손가락용. 모양을 키우고 누르는 영역을 44px로 넓힌다. */
  touch?: boolean
}

export function TaskStatusCheckbox({
  status,
  taskTitle,
  onStatusChange,
  compact = false,
  large = false,
  touch = false,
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
            className={cn(
              "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              large && "rounded-full",
              touch &&
                (large
                  ? "relative after:absolute after:-inset-[9px]"
                  : "relative after:absolute after:-inset-3")
            )}
          />
        }
      >
        <TaskStatusGlyph
          status={status}
          compact={compact}
          large={large}
          touch={touch}
        />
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
