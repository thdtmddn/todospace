"use client"

import { useSyncExternalStore } from "react"

import { formatDateKey } from "@/lib/date-key"

// 날짜가 바뀐 뒤 창으로 돌아오면 다시 읽는다.
function subscribe(listener: () => void) {
  window.addEventListener("focus", listener)
  document.addEventListener("visibilitychange", listener)
  return () => {
    window.removeEventListener("focus", listener)
    document.removeEventListener("visibilitychange", listener)
  }
}

/**
 * 사용자 기준 오늘(yyyy-MM-dd). 서버는 시간대를 모르므로
 * 서버와 hydration 중에는 null이다.
 */
export function useToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => formatDateKey(new Date()),
    () => null
  )
}
