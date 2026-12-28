"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import { CalendarIcon } from "lucide-react"

const OPEN_DELAY = 120

/** 작업을 끄는 동안 오른쪽에 보이는 놓을 곳. 잠시 머물면 onHover를 부른다. */
export function CalendarDropHint({
  onHover,
  onDrop,
}: {
  onHover: () => void
  onDrop: () => void
}) {
  const [over, setOver] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const cancel = () => {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }
  useEffect(() => cancel, [])

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    setOver(true)
    timer.current ??= window.setTimeout(onHover, OPEN_DELAY)
  }

  return (
    <div
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
          return
        }
        cancel()
        setOver(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        cancel()
        onDrop()
      }}
      className={cn(
        "fixed inset-y-0 right-0 z-40 flex w-[200px] animate-in flex-col items-center justify-center gap-3 border-l-2 border-dashed px-4 text-center text-sm font-medium break-keep text-foreground backdrop-blur-md duration-150 ease-in fade-in-0 slide-in-from-right-4 motion-reduce:animate-none",
        over
          ? "border-primary bg-[color-mix(in_oklab,var(--primary)_16%,var(--background))]/90"
          : "border-primary/50 bg-[color-mix(in_oklab,var(--primary)_7%,var(--background))]/80"
      )}
    >
      <CalendarIcon aria-hidden="true" className="size-6" />
      <span>
        여기로 끌면
        <br />
        캘린더가 열려요
      </span>
    </div>
  )
}
