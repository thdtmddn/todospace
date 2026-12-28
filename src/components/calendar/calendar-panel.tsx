"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { cn } from "cn"

import { CalendarDropHint } from "@/components/calendar/calendar-drop-hint"
import { CalendarPanelContent } from "@/components/calendar/calendar-panel-content"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppPathname } from "@/hooks/use-app-pathname"
import {
  getTaskDragServerSnapshot,
  getTaskDragSnapshot,
  subscribeTaskDrag,
} from "@/lib/task-drag"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

const EDGE_WIDTH = 4
const EDGE_DELAY = 200
/** 끌어서 연 패널에서 마우스가 나간 뒤 닫히기까지 */
const CLOSE_DELAY = 150

/** 이것들이 떠 있는 동안에는 가장자리에 머물러도 열지 않는다. */
const POPUP_SELECTOR = [
  "dialog-content",
  "sheet-content",
  "drawer-popup",
  "context-menu-content",
  "context-menu-sub-content",
  "dropdown-menu-content",
  "dropdown-menu-sub-content",
  "popover-content",
]
  .map((slot) => `[data-slot="${slot}"]`)
  .join(",")

function isPopupOpen(ignore?: Element | null) {
  return Array.from(document.querySelectorAll(POPUP_SELECTOR)).some(
    (element) => element !== ignore && element.checkVisibility()
  )
}

/** 마우스가 화면 오른쪽 끝에 잠시 머물면 onHover를 부른다. */
function useRightEdgeHover(enabled: boolean, onHover: () => void) {
  useEffect(() => {
    if (!enabled) return
    let timer: number | undefined
    const cancel = () => {
      window.clearTimeout(timer)
      timer = undefined
    }
    const handleMove = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" ||
        event.buttons !== 0 ||
        event.clientX < window.innerWidth - EDGE_WIDTH
      ) {
        cancel()
        return
      }
      if (timer !== undefined) return
      timer = window.setTimeout(() => {
        timer = undefined
        if (!isPopupOpen()) onHover()
      }, EDGE_DELAY)
    }
    // relatedTarget이 없으면 포인터가 문서를 벗어난 것이다.
    const handleOut = (event: PointerEvent) => {
      if (event.relatedTarget === null) cancel()
    }
    document.addEventListener("pointermove", handleMove)
    document.addEventListener("pointerdown", cancel, true)
    document.addEventListener("pointerout", handleOut)
    return () => {
      cancel()
      document.removeEventListener("pointermove", handleMove)
      document.removeEventListener("pointerdown", cancel, true)
      document.removeEventListener("pointerout", handleOut)
    }
  }, [enabled, onHover])
}

/**
 * 끌어서 연 패널은 마우스가 패널 밖에 있게 되면 닫힌다.
 * 패널 위에서 끌기가 끝나면 마우스가 밖으로 나갈 때까지 둔다.
 */
function useDragAutoClose(
  open: boolean,
  panelRef: React.RefObject<HTMLDivElement | null>,
  close: () => void
) {
  const openedByDragRef = useRef(false)

  useEffect(() => {
    if (!open || !openedByDragRef.current) return
    let timer: number | undefined
    // 끄는 동안 마지막으로 알게 된 마우스 위치
    let lastX: number | null = null

    // 밀려 들어오는 중에도 맞도록 위치 대신 너비로 잰다.
    const isOutside = (clientX: number) => {
      const panel = panelRef.current
      return panel !== null && clientX < window.innerWidth - panel.offsetWidth
    }
    const cancel = () => {
      window.clearTimeout(timer)
      timer = undefined
    }
    const schedule = () => {
      if (timer !== undefined || isPopupOpen(panelRef.current)) return
      timer = window.setTimeout(() => {
        timer = undefined
        if (!isPopupOpen(panelRef.current)) close()
      }, CLOSE_DELAY)
    }
    const handleDragPosition = (event: DragEvent) => {
      // Esc로 취소한 dragend는 좌표가 0, 0일 수 있다.
      if (event.type === "dragend" && !event.clientX && !event.clientY) return
      lastX = event.clientX
    }
    // 빨리 놓으면 dragover가 늦어서 drop과 dragend의 위치도 본다.
    const dragEvents = ["dragover", "drop", "dragend"] as const
    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      if (!isOutside(event.clientX)) cancel()
      else if (event.buttons === 0) schedule()
    }
    const unlisten = () => {
      dragEvents.forEach((type) =>
        window.removeEventListener(type, handleDragPosition, true)
      )
      document.removeEventListener("pointermove", handleMove)
    }
    // 끄는 동안에는 위치만 기억하고, 아닐 때는 마우스가 나가는지 본다.
    const sync = () => {
      cancel()
      unlisten()
      if (getTaskDragSnapshot()) {
        lastX = null
        // task-drag가 document에서 끌기를 끝내기 전에 읽도록 window에 건다.
        dragEvents.forEach((type) =>
          window.addEventListener(type, handleDragPosition, true)
        )
        return
      }
      document.addEventListener("pointermove", handleMove)
      if (lastX !== null && isOutside(lastX)) schedule()
    }

    sync()
    const unsubscribe = subscribeTaskDrag(sync)
    return () => {
      unsubscribe()
      cancel()
      unlisten()
      openedByDragRef.current = false
    }
  }, [open, close, panelRef])

  return useCallback(() => {
    openedByDragRef.current = true
  }, [])
}

type OpenedBy = "hover" | "pointer" | "keyboard"

/** PC 화면 오른쪽에서 밀려 나오는 캘린더 */
export function CalendarPanel({
  initialTasks,
  initialProjects,
}: {
  initialTasks: TaskRecord[]
  initialProjects: ProjectItem[]
}) {
  const onCalendar = useAppPathname() === "/calendar"
  const [open, setOpen] = useState(false)
  const [openedBy, setOpenedBy] = useState<OpenedBy>("hover")
  const handleRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // 캘린더 화면에 다녀오면 닫혀 있어야 한다.
  if (onCalendar && open) setOpen(false)

  const openByHover = useCallback(() => {
    setOpenedBy("hover")
    setOpen(true)
  }, [])
  useRightEdgeHover(!onCalendar && !open, openByHover)

  const dragging =
    useSyncExternalStore(
      subscribeTaskDrag,
      getTaskDragSnapshot,
      getTaskDragServerSnapshot
    ) !== null
  const close = useCallback(() => setOpen(false), [])
  const openedByDrag = useDragAutoClose(open, panelRef, close)
  const openByDrag = useCallback(() => {
    openedByDrag()
    openByHover()
  }, [openedByDrag, openByHover])

  if (onCalendar) return null

  return (
    <>
      <button
        ref={handleRef}
        type="button"
        aria-label="캘린더 열기"
        onClick={(event) => {
          // 키보드로 누른 click은 detail이 0이다.
          setOpenedBy(event.detail === 0 ? "keyboard" : "pointer")
          setOpen(true)
        }}
        className={cn(
          "group fixed top-1/2 right-0 z-40 flex h-16 w-2.5 -translate-y-1/2 cursor-pointer items-center justify-end rounded-l-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
          (open || dragging) && "invisible"
        )}
      >
        <span className="h-12 w-1 rounded-l-full bg-muted-foreground/30 transition-colors group-hover:bg-muted-foreground/60 group-focus-visible:bg-muted-foreground/60" />
      </button>

      {dragging && !open ? (
        // 열리기 전에 놓으면 작업은 옮기지 않고, 끌어서 연 것처럼 연다.
        <CalendarDropHint onHover={openByDrag} onDrop={openByDrag} />
      ) : null}

      <Sheet
        open={open}
        modal={false}
        onOpenChange={(nextOpen, details) => {
          if (!nextOpen && shouldStayOpen(details.reason, details.event)) {
            details.cancel()
            return
          }
          setOpen(nextOpen)
        }}
      >
        <SheetContent
          ref={panelRef}
          side="right"
          showOverlay={false}
          showCloseButton={false}
          // 입력 중인 칸의 포커스를 빼앗지 않는다. 키보드로 열었을 때만 옮긴다.
          // 첫 버튼에 두면 툴팁이 떠서 첫 Esc를 가져가므로 패널에 둔다.
          initialFocus={openedBy === "keyboard" ? panelRef : false}
          finalFocus={() => {
            const active = document.activeElement
            return openedBy === "keyboard" &&
              (active === document.body || panelRef.current?.contains(active))
              ? handleRef.current
              : false
          }}
          className="gap-0 outline-none ease-in data-ending-style:opacity-100 data-starting-style:opacity-100 motion-reduce:transition-none data-[side=right]:w-[min(640px,calc(100vw-4rem))] data-[side=right]:data-ending-style:translate-x-full data-[side=right]:data-starting-style:translate-x-full data-[side=right]:sm:max-w-none"
        >
          <CalendarPanelContent
            initialTasks={initialTasks}
            initialProjects={initialProjects}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}

/** 포커스만 나가거나, 알림·팝업을 누르거나, 밖에서 화면을 민 것으로는 닫지 않는다. */
function shouldStayOpen(reason: string, event: Event) {
  if (reason === "focus-out") return true
  if (reason !== "outside-press") return false
  // 터치는 끌기만 해도 닫으려 한다. 탭(mousedown)만 받는다.
  if (event.type.startsWith("touch")) return true
  return (
    event.target instanceof Element &&
    event.target.closest(
      '[data-sonner-toaster], [data-slot="dialog-overlay"], [data-slot="dialog-content"]'
    ) !== null
  )
}
