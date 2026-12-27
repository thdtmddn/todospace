import type { TaskPriority } from "@/types/calendar"

/**
 * 우선순위 색의 옅은 배경과 테두리. ReUI Alert(c-alert-7, c-alert-8)처럼
 * 테두리는 색의 30%, 배경은 4%를 쓰고 라이트와 다크가 같다. 없음은 기본 모양 그대로 둔다.
 */
export const PRIORITY_CARD_CLASS_NAME: Record<TaskPriority, string> = {
  high: "border-destructive/30 bg-destructive/4 hover:bg-destructive/8",
  medium: "border-warning/30 bg-warning/4 hover:bg-warning/8",
  low: "border-blue-500/30 bg-blue-500/4 hover:bg-blue-500/8",
  none: "",
}

/**
 * 달력 칸의 작은 카드는 테두리를 inset ring으로 그린다.
 * 기본 칩의 dark: 배경을 덮어야 해서 dark:를 함께 쓴다.
 */
export const PRIORITY_CHIP_CLASS_NAME: Record<TaskPriority, string> = {
  high: "bg-destructive/4 inset-ring-destructive/30 hover:bg-destructive/8 dark:bg-destructive/4 dark:hover:bg-destructive/8",
  medium:
    "bg-warning/4 inset-ring-warning/30 hover:bg-warning/8 dark:bg-warning/4 dark:hover:bg-warning/8",
  low: "bg-blue-500/4 inset-ring-blue-500/30 hover:bg-blue-500/8 dark:bg-blue-500/4 dark:hover:bg-blue-500/8",
  none: "",
}
