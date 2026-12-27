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

/** '완료 숨기기'의 아이콘 버튼. 완료한 것이 하나도 없으면 보이지 않는다. */
export function HideDoneButton({
  tasks,
}: {
  tasks: ReadonlyArray<ToggleTask>
}) {
  const [hideDone, setHideDone] = useHideDone()

  if (!tasks.some(hasDone)) return null

  return (
    <Button
      type="button"
      variant={hideDone ? "secondary" : "ghost"}
      size="icon-lg"
      aria-pressed={hideDone}
      aria-label="완료 숨기기"
      className="relative after:absolute after:-inset-[5px]"
      onClick={() => setHideDone(!hideDone)}
    >
      {hideDone ? (
        <EyeOffIcon aria-hidden="true" />
      ) : (
        <EyeIcon aria-hidden="true" />
      )}
    </Button>
  )
}
