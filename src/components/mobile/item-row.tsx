"use client"

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react"
import Link from "next/link"

import { ItemActionSheet } from "@/components/mobile/item-action-sheet"
import {
  LONG_PRESS_MS,
  LONG_PRESS_SLOP,
  swallowTouchEnd,
} from "@/components/mobile/use-row-gestures"
import type { ItemKind } from "@/hooks/use-item-actions"

/** 누르면 이동하고, 길게 누르면 메뉴. 세로 스크롤은 아무것도 하지 않는다. */
function useLongPress(onLongPress: () => void) {
  const pressRef = useRef<{ x: number; y: number; timer?: number } | null>(null)
  const pointerTypeRef = useRef("")
  const suppressClickRef = useRef(false)
  /** 길게 누르기와 contextmenu가 겹쳐도 메뉴는 한 번만 연다. */
  const shownRef = useRef(false)

  useEffect(() => () => window.clearTimeout(pressRef.current?.timer), [])

  const cancel = () => {
    window.clearTimeout(pressRef.current?.timer)
    pressRef.current = null
  }

  const show = (touchTarget: EventTarget | null) => {
    cancel()
    if (shownRef.current) return
    shownRef.current = true
    if (touchTarget) {
      suppressClickRef.current = true
      swallowTouchEnd(touchTarget)
    }
    onLongPress()
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      cancel()
      suppressClickRef.current = false
      shownRef.current = false
      pointerTypeRef.current = event.pointerType
      if (!event.isPrimary || event.button !== 0) return

      const { target, pointerType } = event
      pressRef.current = {
        x: event.clientX,
        y: event.clientY,
        timer: window.setTimeout(() => {
          suppressClickRef.current = true
          navigator.vibrate?.(10)
          show(pointerType === "mouse" ? null : target)
        }, LONG_PRESS_MS),
      }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current
      if (!press) return
      const distance = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y
      )
      if (distance > LONG_PRESS_SLOP) {
        suppressClickRef.current = true
        cancel()
      }
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onContextMenu(event: MouseEvent<HTMLElement>) {
      event.preventDefault()
      const touching =
        pressRef.current !== null && pointerTypeRef.current !== "mouse"
      show(touching ? event.target : null)
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!suppressClickRef.current) return
      suppressClickRef.current = false
      event.preventDefault()
      event.stopPropagation()
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      suppressClickRef.current = false
      shownRef.current = false
      if (
        event.key === "ContextMenu" ||
        (event.shiftKey && event.key === "F10")
      ) {
        event.preventDefault()
        onLongPress()
      }
    },
  }
}

/** Book·Project 목록의 한 줄. 길게 누르면 메뉴가 올라온다. */
export function ItemRow({
  item,
  href,
  leading,
  meta,
  trailing,
}: {
  item: { kind: ItemKind; id: string; name: string }
  href: string
  leading: ReactNode
  meta?: ReactNode
  /** 링크 안에 놓이므로 누를 수 없는 표시만 넣는다. */
  trailing?: ReactNode
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const handlers = useLongPress(() => setMenuOpen(true))

  return (
    <>
      {/* 메뉴의 이벤트가 줄의 조작으로 올라오지 않게 형제로 둔다. */}
      <div {...handlers} className="border-b border-border/60">
        <Link
          href={href}
          draggable={false}
          className="flex min-h-12 items-center gap-3 px-4 py-1.5 outline-hidden transition-colors select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:bg-muted/60 motion-reduce:transition-none"
        >
          <span className="flex shrink-0 text-muted-foreground">{leading}</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[15px] leading-5">{item.name}</span>
            {meta ? (
              <span className="min-w-0 truncate text-xs leading-4 text-muted-foreground">
                {meta}
              </span>
            ) : null}
          </span>
          {trailing}
        </Link>
      </div>
      <ItemActionSheet item={item} open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  )
}
