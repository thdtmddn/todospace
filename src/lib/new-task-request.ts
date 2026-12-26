// Tiny framework-agnostic store: while the calendar is on screen, the sidebar
// asks it for a new task, so the calendar (which owns the task list) opens the
// detail dialog for its selected date.

let pending = false
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function subscribeNewTaskRequest(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getNewTaskRequestSnapshot() {
  return pending
}

export function getNewTaskRequestServerSnapshot() {
  return false
}

export function requestNewTask() {
  if (pending) return
  pending = true
  emit()
}

export function clearNewTaskRequest() {
  if (!pending) return
  pending = false
  emit()
}
