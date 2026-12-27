"use client"

import type { ReactNode } from "react"
import { cn } from "cn"
import { CheckIcon, EllipsisIcon, RotateCcwIcon } from "lucide-react"

import {
  SWIPE_THRESHOLD,
  useRowGestures,
} from "@/components/mobile/use-row-gestures"

export function SwipeRow({
  children,
  done,
  onComplete,
  onMenu,
  onOpen,
  className,
}: {
  children: ReactNode
  done: boolean
  /** 없으면 오른쪽으로 밀리지 않는다. */
  onComplete?: () => void
  onMenu: () => void
  onOpen: () => void
  className?: string
}) {
  const { offset, swiping, handlers } = useRowGestures({
    onOpen,
    onMenu,
    onComplete,
  })
  const armed = Math.abs(offset) >= SWIPE_THRESHOLD
  const CompleteIcon = done ? RotateCcwIcon : CheckIcon

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {offset > 0 ? (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 flex items-center gap-1.5 bg-emerald-600 px-4 text-[13px] font-semibold text-white",
            !armed && "opacity-70"
          )}
        >
          <CompleteIcon className="size-5" />
          {done ? "다시 열기" : "완료"}
        </div>
      ) : null}
      {offset < 0 ? (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 flex items-center justify-end gap-1.5 bg-muted px-4 text-[13px] font-semibold",
            armed ? "text-foreground" : "text-muted-foreground"
          )}
        >
          더보기
          <EllipsisIcon className="size-5" />
        </div>
      ) : null}
      <div
        role="button"
        tabIndex={0}
        {...handlers}
        style={offset ? { transform: `translateX(${offset}px)` } : undefined}
        className={cn(
          "relative cursor-pointer touch-pan-y bg-background outline-hidden select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
          !swiping &&
            "transition-transform duration-200 motion-reduce:transition-none"
        )}
      >
        {children}
      </div>
    </div>
  )
}
