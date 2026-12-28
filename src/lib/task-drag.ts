// Tiny framework-agnostic store of the task card being dragged, so the calendar
// side panel can offer itself as a drop target.

export interface DraggedTask {
  id: string
  /** yyyy-MM-dd, null이면 날짜 없음 */
  scheduledDate: string | null
}

let current: DraggedTask | null = null
let dropPath: EventTarget[] = []
let startTimer: ReturnType<typeof setTimeout> | undefined
let dropTimer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function emit() {
  // 끄는 동안 토스트가 놓을 곳을 가리지 않게 한다. (globals.css)
  document.documentElement.toggleAttribute("data-task-dragging", current !== null)
  listeners.forEach((listener) => listener())
}

export function subscribeTaskDrag(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getTaskDragSnapshot() {
  return current
}

export function getTaskDragServerSnapshot() {
  return null
}

/** 마지막 끌기가 놓인 곳까지의 경로. 취소했으면 비어 있다. */
export function getTaskDropPath() {
  return dropPath
}

export function startTaskDrag(task: DraggedTask) {
  endTaskDrag()
  dropPath = []
  document.addEventListener("drop", handleDrop, true)
  document.addEventListener("dragend", handleDragEnd, true)
  document.addEventListener("pointermove", handlePointerMove, true)
  // Chrome은 dragstart 중에 DOM이 바뀌면 끌기를 취소하므로 이벤트 뒤에 알린다.
  startTimer = setTimeout(() => {
    current = task
    emit()
  }, 0)
}

export function endTaskDrag() {
  clearTimeout(startTimer)
  clearTimeout(dropTimer)
  dropTimer = undefined
  document.removeEventListener("drop", handleDrop, true)
  document.removeEventListener("dragend", handleDragEnd, true)
  document.removeEventListener("pointermove", handlePointerMove, true)
  if (current === null) return
  current = null
  emit()
}

// 끌던 요소가 놓으면서 사라지면 dragend가 오지 않으므로 drop에서도 끝낸다.
function handleDrop(event: DragEvent) {
  dropPath = event.composedPath()
  const target = event.target
  // 입력칸에 놓아도 작업 id가 적히지 않게 한다.
  if (
    target instanceof HTMLElement &&
    target.closest("input, textarea, [contenteditable=true]")
  ) {
    event.preventDefault()
  }
  // 놓인 곳의 onDrop이 먼저 돌도록 끝내기는 미룬다.
  dropTimer = setTimeout(endTaskDrag, 0)
}

function handleDragEnd() {
  if (dropTimer === undefined) endTaskDrag()
}

function handlePointerMove(event: PointerEvent) {
  if (event.buttons === 0) endTaskDrag()
}
