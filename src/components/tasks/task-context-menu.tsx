"use client"

import type { ReactNode } from "react"
import { addDays, nextMonday, startOfDay } from "date-fns"
import {
  CalendarArrowUpIcon,
  CalendarIcon,
  CalendarOffIcon,
  CalendarPlusIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { formatDateKey } from "@/lib/date-key"

type TaskContextMenuProps = {
  children: ReactNode
  /** 감싸는 영역의 클래스 */
  className?: string
  onOpen: () => void
  onDelete: () => void
} & (
  | {
      kind?: "task"
      /** yyyy-MM-dd, null이면 날짜 없음 */
      scheduledDate: string | null
      onMove: (date: Date | null) => void
    }
  | { kind: "subtask" }
)

/** 우클릭 메뉴와 모바일 메뉴가 함께 쓰는 이동할 날짜 */
export function getMoveTargets(today: Date) {
  return [
    { label: "오늘로", date: today, icon: CalendarIcon },
    { label: "내일로", date: addDays(today, 1), icon: CalendarArrowUpIcon },
    { label: "다음 주로", date: nextMonday(today), icon: CalendarPlusIcon },
    { label: "날짜 없애기", date: null, icon: CalendarOffIcon },
  ]
}

/** 메뉴가 열릴 때 그려지므로 '오늘'은 그때 기준이다. */
function MoveItems({
  scheduledDate,
  onMove,
}: {
  scheduledDate: string | null
  onMove: (date: Date | null) => void
}) {
  const targets = getMoveTargets(startOfDay(new Date()))

  return targets.map(({ label, date, icon: Icon }) => (
    <ContextMenuItem
      key={label}
      disabled={(date && formatDateKey(date)) === scheduledDate}
      onClick={() => onMove(date)}
    >
      <Icon aria-hidden="true" />
      {label}
    </ContextMenuItem>
  ))
}

/**
 * 작업 카드·칩을 감싸는 우클릭 메뉴. 안의 요소에 포커스가 있으면
 * Shift+F10이나 메뉴 키로도 열린다.
 */
export function TaskContextMenu(props: TaskContextMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className={props.className}>
        {props.children}
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-40">
        <ContextMenuItem onClick={props.onOpen}>
          <PencilIcon aria-hidden="true" />
          열기
        </ContextMenuItem>
        {props.kind === "subtask" ? null : (
          <MoveItems
            scheduledDate={props.scheduledDate}
            onMove={props.onMove}
          />
        )}
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onClick={props.onDelete}>
          <Trash2Icon aria-hidden="true" />
          {props.kind === "subtask" ? "하위 작업 삭제" : "삭제"}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
