"use client"

import { useRef, useState, type KeyboardEvent } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { toast } from "sonner"

import { parseDateKey } from "@/lib/date-key"
import { createTasks, parseQuickAdd, type QuickAddItem } from "@/lib/quick-add"
import { createClient } from "@/lib/supabase/client"

/** 캘린더와 같이 일요일에 시작한다. */
const WEEK_STARTS_ON = 0
const TOAST_LINES = 3

function describeDates({ date, dueDate }: QuickAddItem) {
  const parts = [
    date ? format(date, "M월 d일") : null,
    dueDate ? `마감 ${format(parseDateKey(dueDate), "M/d")}` : null,
  ].filter(Boolean)
  return parts.join(" · ") || "날짜 없음"
}

/**
 * 한 줄이 작업 하나. Enter로 추가, Shift+Enter로 줄바꿈.
 * submitOnEnter가 false면 Enter도 줄바꿈이다(모바일의 큰 입력창).
 * defaultDate는 날짜를 적지 않은 줄의 예정일이다(캘린더에서 고른 날).
 */
export function useQuickAdd(
  projectId: string | null = null,
  {
    submitOnEnter = true,
    defaultDate = null,
  }: { submitOnEnter?: boolean; defaultDate?: Date | null } = {}
) {
  const router = useRouter()
  const [text, setText] = useState("")
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)

  /** 저장했으면 true */
  const submit = async (): Promise<boolean> => {
    if (pendingRef.current) return false
    const items = parseQuickAdd(text, new Date(), WEEK_STARTS_ON).map(
      (item) => ({ ...item, date: item.date ?? defaultDate })
    )
    if (items.length === 0) return false

    pendingRef.current = true
    setPending(true)
    try {
      await createTasks(createClient(), items, projectId)
      setText("")
      toast.success(`작업 ${items.length}개를 추가했습니다`, {
        description: (
          <>
            {items.slice(0, TOAST_LINES).map((item, index) => (
              <span key={index} className="block">
                {item.title} · {describeDates(item)}
              </span>
            ))}
            {items.length > TOAST_LINES ? (
              <span className="block">외 {items.length - TOAST_LINES}개</span>
            ) : null}
          </>
        ),
      })
      router.refresh()
      return true
    } catch {
      toast.error("작업 추가에 실패했습니다", {
        description: "적은 내용은 입력칸에 남아 있습니다.",
      })
      return false
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!submitOnEnter) return
    // 한글 조합 중의 Enter는 글자를 확정할 뿐이다.
    if (event.key !== "Enter" || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    event.currentTarget.form?.requestSubmit()
  }

  return { text, setText, pending, submit, handleKeyDown }
}
