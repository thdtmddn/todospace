"use client"

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react"

/** 이만큼 밀고 놓아야 동작한다. */
export const SWIPE_THRESHOLD = 72
/** 이만큼 움직이면 밀기인지 스크롤인지 정한다. */
const SWIPE_SLOP = 10
export const LONG_PRESS_SLOP = 8
export const LONG_PRESS_MS = 450

interface Press {
  pointerId: number
  x: number
  y: number
  dx: number
  /** ignore: 스크롤이거나 이미 처리한 누름 */
  mode: "pending" | "swipe" | "ignore"
  timer?: number
}

/** 줄 안의 체크박스처럼 자기 동작이 있는 요소 */
function isControl(target: EventTarget) {
  return (
    target instanceof Element && target.closest("[data-row-control]") !== null
  )
}

/** 포털로 그린 메뉴의 이벤트도 React 트리를 따라 올라오므로 걸러낸다. */
function isInside(event: { currentTarget: Element; target: EventTarget }) {
  return event.currentTarget.contains(event.target as Node)
}

/**
 * 길게 누른 손가락을 뗄 때 생기는 click이 그 사이에 열린 메뉴를 누르지 않게 한다.
 * touchend는 처음 누른 요소에 오므로 거기에 건다.
 */
export function swallowTouchEnd(target: EventTarget) {
  const cleanup = () => {
    target.removeEventListener("touchend", swallow)
    target.removeEventListener("touchcancel", cleanup)
  }
  const swallow = (event: Event) => {
    cleanup()
    if (event.cancelable) event.preventDefault()
  }
  target.addEventListener("touchend", swallow, { passive: false })
  target.addEventListener("touchcancel", cleanup)
}

/** 문턱을 넘으면 뻑뻑해진다. */
function resist(dx: number) {
  const distance = Math.abs(dx)
  if (distance <= SWIPE_THRESHOLD) return dx
  return Math.sign(dx) * (SWIPE_THRESHOLD + (distance - SWIPE_THRESHOLD) * 0.3)
}

/**
 * 목록 한 줄의 손가락 조작: 누르면 열기, 오른쪽으로 밀면 완료,
 * 왼쪽으로 밀거나 길게 누르면 메뉴. 세로 스크롤은 아무것도 하지 않는다.
 * 대상 요소에는 touch-action: pan-y가 있어야 한다.
 */
export function useRowGestures({
  onOpen,
  onMenu,
  onComplete,
}: {
  onOpen: () => void
  onMenu: () => void
  onComplete?: () => void
}) {
  const [offset, setOffset] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const pressRef = useRef<Press | null>(null)
  const pointerTypeRef = useRef("")
  /** 밀기나 길게 누르기 뒤에 따라오는 click을 버린다. */
  const suppressClickRef = useRef(false)
  /** 길게 누르기와 contextmenu가 겹쳐도 메뉴는 한 번만 연다. */
  const menuShownRef = useRef(false)

  useEffect(() => () => window.clearTimeout(pressRef.current?.timer), [])

  const reset = () => {
    window.clearTimeout(pressRef.current?.timer)
    pressRef.current = null
    setSwiping(false)
    setOffset(0)
  }

  const showMenu = (touchTarget: EventTarget | null) => {
    if (menuShownRef.current) return
    menuShownRef.current = true
    if (touchTarget) {
      suppressClickRef.current = true
      swallowTouchEnd(touchTarget)
    }
    onMenu()
  }

  const handlers = {
    // 체크박스가 pointerdown을 멈추므로 capture에서 받는다.
    onPointerDownCapture(event: PointerEvent<HTMLElement>) {
      if (!isInside(event)) return
      suppressClickRef.current = false
      menuShownRef.current = false
      pointerTypeRef.current = event.pointerType
      // 두 번째 손가락이 닿으면 하던 조작을 버린다.
      if (!event.isPrimary) {
        reset()
        return
      }
      if (event.button !== 0) return

      const onControl = isControl(event.target)
      // 마우스는 체크박스를 누르는 순간 메뉴가 열려 밀기를 함께 받지 않는다.
      if (onControl && event.pointerType === "mouse") return

      window.clearTimeout(pressRef.current?.timer)
      const press: Press = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        dx: 0,
        mode: "pending",
      }
      pressRef.current = press

      if (onControl) return
      const target = event.target
      press.timer = window.setTimeout(() => {
        press.mode = "ignore"
        suppressClickRef.current = true
        navigator.vibrate?.(10)
        showMenu(event.pointerType === "mouse" ? null : target)
      }, LONG_PRESS_MS)
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current
      if (!press || press.pointerId !== event.pointerId) return
      if (press.mode === "ignore") return
      // 줄 밖에서 마우스를 놓으면 pointerup을 받지 못한다.
      if (event.pointerType === "mouse" && event.buttons === 0) {
        reset()
        return
      }

      const dx = event.clientX - press.x
      const dy = event.clientY - press.y

      if (press.mode === "pending") {
        const distance = Math.hypot(dx, dy)
        if (distance > LONG_PRESS_SLOP) window.clearTimeout(press.timer)
        if (distance < SWIPE_SLOP) return

        suppressClickRef.current = true
        if (Math.abs(dx) <= Math.abs(dy) * 1.2) {
          press.mode = "ignore"
          return
        }
        press.mode = "swipe"
        setSwiping(true)
        event.currentTarget.setPointerCapture(event.pointerId)
      }

      press.dx = dx
      setOffset(dx > 0 && !onComplete ? 0 : resist(dx))
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const press = pressRef.current
      if (!press || press.pointerId !== event.pointerId) return
      const dx = press.mode === "swipe" ? press.dx : 0
      reset()
      if (dx >= SWIPE_THRESHOLD) onComplete?.()
      else if (dx <= -SWIPE_THRESHOLD) onMenu()
    },
    // 브라우저가 스크롤을 가져가면 여기로 온다.
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (pressRef.current?.pointerId === event.pointerId) reset()
    },
    onContextMenu(event: MouseEvent<HTMLElement>) {
      if (!isInside(event)) return
      event.preventDefault()
      if (isControl(event.target)) return
      const press = pressRef.current
      // 밀거나 스크롤하는 중에는 메뉴를 열지 않는다.
      if (press && press.mode !== "pending") return
      if (press) {
        window.clearTimeout(press.timer)
        press.mode = "ignore"
      }
      showMenu(
        press && pointerTypeRef.current !== "mouse" ? event.target : null
      )
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!isInside(event) || !suppressClickRef.current) return
      suppressClickRef.current = false
      event.preventDefault()
      event.stopPropagation()
    },
    onClick(event: MouseEvent<HTMLElement>) {
      if (isInside(event)) onOpen()
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      suppressClickRef.current = false
      if (event.target !== event.currentTarget) return
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onOpen()
      } else if (
        event.key === "ContextMenu" ||
        (event.shiftKey && event.key === "F10")
      ) {
        event.preventDefault()
        onMenu()
      }
    },
  }

  return { offset, swiping, handlers }
}
