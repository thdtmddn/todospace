"use client"

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { cn } from "cn"
import { ArrowUpIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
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

interface QuickAddInputProps {
  projectId?: string | null
  /** 한 줄 높이의 작은 모양 */
  compact?: boolean
  placeholder?: string
  className?: string
}

/** 한 줄이 작업 하나. Enter로 추가, Shift+Enter로 줄바꿈. */
export function QuickAddInput({
  projectId = null,
  compact = false,
  placeholder = "할 일을 적고 Enter (예: 내일까지 수학 숙제)",
  className,
}: QuickAddInputProps) {
  const router = useRouter()
  const [text, setText] = useState("")
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)

  const submit = async () => {
    if (pendingRef.current) return
    const items = parseQuickAdd(text, new Date(), WEEK_STARTS_ON)
    if (items.length === 0) return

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
    } catch {
      toast.error("작업 추가에 실패했습니다", {
        description: "적은 내용은 입력칸에 남아 있습니다.",
      })
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void submit()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // 한글 조합 중의 Enter는 글자를 확정할 뿐이다.
    if (event.key !== "Enter" || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    void submit()
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex items-end gap-2", className)}>
      <Textarea
        rows={compact ? 1 : 3}
        value={text}
        readOnly={pending}
        aria-label="새 할 일"
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        className={cn(
          "max-h-40 min-w-0 flex-1 resize-none rounded-xl px-3.5",
          compact ? "min-h-10 py-2" : "min-h-24 py-3"
        )}
      />
      <Button
        type="submit"
        size="icon-lg"
        variant={text.trim() ? "default" : "secondary"}
        className="size-10 rounded-xl"
        aria-label="할 일 추가"
        disabled={pending || !text.trim()}
      >
        <ArrowUpIcon aria-hidden="true" />
      </Button>
    </form>
  )
}
