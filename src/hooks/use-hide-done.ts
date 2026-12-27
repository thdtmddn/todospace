"use client"

import { useSyncExternalStore } from "react"

const STORAGE_KEY = "todospace:hide-done"
const listeners = new Set<() => void>()

function read() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function setHideDone(next: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(next))
  } catch {
    // 저장소를 못 쓰면 바꿀 수 없다.
  }
  listeners.forEach((listener) => listener())
}

/**
 * '완료 숨기기' 설정. 모든 목록이 함께 쓴다.
 * 서버와 첫 화면에서는 false라서 hydration이 어긋나지 않는다.
 */
export function useHideDone() {
  const hideDone = useSyncExternalStore(subscribe, read, () => false)
  return [hideDone, setHideDone] as const
}
