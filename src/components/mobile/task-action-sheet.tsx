"use client"

import { useState } from "react"
import { startOfDay } from "date-fns"
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"

import { BottomSheet } from "@/components/mobile/bottom-sheet"
import { DatePickerPanel } from "@/components/tasks/date-picker-panel"
import { getMoveTargets } from "@/components/tasks/task-context-menu"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { formatDateKey, parseDateKey } from "@/lib/date-key"

interface TaskActionTarget {
  title: string
  kind: "task" | "subtask"
  /** yyyy-MM-dd, null이면 날짜 없음 */
  scheduledDate?: string | null
}

const ROW_CLASS_NAME = "h-12 w-full justify-start gap-3 px-3 text-[15px]"

/** 길게 누르거나 왼쪽으로 밀면 올라오는 메뉴. PC의 우클릭 메뉴와 같다. */
export function TaskActionSheet({
  target,
  onOpenChange,
  onOpen,
  onMove,
  onDelete,
}: {
  /** null이면 닫힌다. */
  target: TaskActionTarget | null
  onOpenChange: (open: boolean) => void
  onOpen: () => void
  onMove?: (date: Date | null) => void
  onDelete: () => void
}) {
  const open = target !== null
  const [picking, setPicking] = useState(false)
  // 닫히는 동안에도 내용이 남아 있게 마지막 대상을 기억한다.
  const [last, setLast] = useState({ open, target })
  if (
    open !== last.open ||
    (target &&
      (target.title !== last.target?.title ||
        target.kind !== last.target.kind ||
        target.scheduledDate !== last.target.scheduledDate))
  ) {
    setLast({ open, target: target ?? last.target })
    if (open && !last.open) setPicking(false)
  }
  const shown = target ?? last.target
  const scheduledDate = shown?.scheduledDate ?? null
  const canMove = shown?.kind === "task" && onMove !== undefined

  const run = (action: () => void) => {
    action()
    onOpenChange(false)
  }

  const move = (date: Date | null) => {
    run(() => {
      // 같은 날짜를 다시 고르면 옮기지 않는다.
      if ((date && formatDateKey(date)) !== scheduledDate) onMove?.(date)
    })
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={shown?.title || "제목 없는 할 일"}
      description="할 일에 할 수 있는 동작"
    >
      {picking && canMove ? (
        <div className="flex flex-col gap-2.5 px-4 pt-2 pb-4 [&_[data-slot=calendar]]:[--cell-size:--spacing(11)] [&>button]:h-11">
          <Button
            type="button"
            variant="ghost"
            className="justify-start self-start"
            onClick={() => setPicking(false)}
          >
            <ChevronLeftIcon aria-hidden="true" />
            뒤로
          </Button>
          <DatePickerPanel
            value={scheduledDate ? parseDateKey(scheduledDate) : null}
            onChange={move}
            clearLabel="날짜 없음"
          />
        </div>
      ) : (
        <div className="flex flex-col gap-1 px-2 pt-2 pb-3">
          <Button
            type="button"
            variant="ghost"
            className={ROW_CLASS_NAME}
            onClick={() => run(onOpen)}
          >
            <PencilIcon aria-hidden="true" />
            열기
          </Button>
          {canMove ? (
            <>
              <div className="grid grid-cols-2 gap-1.5 px-1">
                {getMoveTargets(startOfDay(new Date())).map(
                  ({ label, date, icon: Icon }) => (
                    <Button
                      key={label}
                      type="button"
                      variant="secondary"
                      className="h-12 justify-start gap-2.5 px-3 text-[15px]"
                      disabled={(date && formatDateKey(date)) === scheduledDate}
                      onClick={() => move(date)}
                    >
                      <Icon aria-hidden="true" />
                      {label}
                    </Button>
                  )
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                className={ROW_CLASS_NAME}
                onClick={() => setPicking(true)}
              >
                <CalendarDaysIcon aria-hidden="true" />
                날짜 선택
              </Button>
            </>
          ) : null}
          <Separator className="my-1" />
          <Button
            type="button"
            variant="ghost"
            className={`${ROW_CLASS_NAME} text-destructive hover:text-destructive`}
            onClick={() => run(onDelete)}
          >
            <Trash2Icon aria-hidden="true" />
            {shown?.kind === "subtask" ? "하위 작업 삭제" : "삭제"}
          </Button>
        </div>
      )}
    </BottomSheet>
  )
}
