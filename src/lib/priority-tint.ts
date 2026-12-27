import type { TaskPriority } from "@/types/calendar"

/** 우선순위 색의 옅은 배경과 테두리. 없음은 기본 모양 그대로 둔다. */
export const PRIORITY_CARD_CLASS_NAME: Record<TaskPriority, string> = {
  high: "border-2 border-red-300 bg-red-50 hover:bg-red-100 dark:border-red-500/50 dark:bg-red-500/10 dark:hover:bg-red-500/15",
  medium:
    "border-2 border-amber-300 bg-amber-50 hover:bg-amber-100 dark:border-amber-500/50 dark:bg-amber-500/10 dark:hover:bg-amber-500/15",
  low: "border-2 border-blue-300 bg-blue-50 hover:bg-blue-100 dark:border-blue-500/50 dark:bg-blue-500/10 dark:hover:bg-blue-500/15",
  none: "",
}

/** 달력 칸의 작은 카드는 테두리를 inset ring으로 그린다. */
export const PRIORITY_CHIP_CLASS_NAME: Record<TaskPriority, string> = {
  high: "bg-red-50 inset-ring-red-300 hover:bg-red-100 dark:bg-red-500/15 dark:inset-ring-red-500/60 dark:hover:bg-red-500/25",
  medium:
    "bg-amber-50 inset-ring-amber-300 hover:bg-amber-100 dark:bg-amber-500/15 dark:inset-ring-amber-500/60 dark:hover:bg-amber-500/25",
  low: "bg-blue-50 inset-ring-blue-300 hover:bg-blue-100 dark:bg-blue-500/15 dark:inset-ring-blue-500/60 dark:hover:bg-blue-500/25",
  none: "",
}
