import { cn } from "cn"
import { FlagIcon } from "lucide-react"

import type { TaskPriority } from "@/types/calendar"

/** 없음은 회색 테두리만, 나머지는 색을 채운다. */
const PRIORITY_FLAG_CLASS_NAME: Record<TaskPriority, string> = {
  high: "fill-current text-red-500",
  medium: "fill-current text-amber-500",
  low: "fill-current text-blue-500",
  none: "fill-none text-muted-foreground",
}

/** 옆에 우선순위 글자를 함께 쓰므로 화면 낭독기에는 숨긴다. */
export function PriorityFlag({
  priority,
  className,
}: {
  priority: TaskPriority
  className?: string
}) {
  return (
    <FlagIcon
      aria-hidden="true"
      className={cn(PRIORITY_FLAG_CLASS_NAME[priority], className)}
    />
  )
}
