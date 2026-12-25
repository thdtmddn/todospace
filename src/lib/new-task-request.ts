// Tiny framework-agnostic store: the sidebar asks for a new task, the calendar
// (which owns the task list) consumes the request and opens the detail dialog.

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
