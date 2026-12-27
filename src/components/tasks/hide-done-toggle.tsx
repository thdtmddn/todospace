"use client"

import { EyeIcon, EyeOffIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useHideDone } from "@/hooks/use-hide-done"
import type { SubtaskItem, TaskStatus } from "@/types/calendar"

interface ToggleTask {
  status?: TaskStatus
  subtasks?: SubtaskItem[]
}

function hasDone(task: ToggleTask): boolean {
  return (
    task.status === "done" ||
    (task.subtasks ?? []).some((item) =>
      hasDone({ status: item.status, subtasks: item.children })
    )
  )
}

/**
 * tasks는 이 버튼이 다스리는 목록의 작업(숨긴 것 포함).
 * 완료한 작업이나 하위 작업이 하나도 없으면 보이지 않는다.
 */
export function HideDoneToggle({
  tasks,
  className,
}: {
  tasks: ReadonlyArray<ToggleTask>
  className?: string
}) {
  const [hideDone, setHideDone] = useHideDone()

  if (!tasks.some(hasDone)) return null

  return (
    <Button
      type="button"
      variant={hideDone ? "secondary" : "ghost"}
      size="sm"
      aria-pressed={hideDone}
      className={className}
      onClick={() => setHideDone(!hideDone)}
    >
      {hideDone ? (
        <EyeOffIcon aria-hidden="true" />
      ) : (
        <EyeIcon aria-hidden="true" />
      )}
      완료 숨기기
    </Button>
  )
}
