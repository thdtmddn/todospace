"use client"

import type { FormEvent } from "react"
import { cn } from "cn"
import { ArrowUpIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useQuickAdd } from "@/hooks/use-quick-add"

interface QuickAddInputProps {
  projectId?: string | null
  /** 날짜를 적지 않은 작업의 예정일 */
  defaultDate?: Date | null
  /** 한 줄 높이의 작은 모양 */
  compact?: boolean
  placeholder?: string
  className?: string
}

/** 한 줄이 작업 하나. Enter로 추가, Shift+Enter로 줄바꿈. */
export function QuickAddInput({
  projectId = null,
  defaultDate = null,
  compact = false,
  placeholder = "할 일을 적고 Enter (예: 내일까지 수학 숙제)",
  className,
}: QuickAddInputProps) {
  const { text, setText, pending, submit, handleKeyDown } =
    useQuickAdd(projectId, { defaultDate })

  const handleSubmit = (event: FormEvent) => {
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
          compact ? "min-h-10 py-2" : "min-h-24 py-3",
          "mobile:min-h-11 mobile:text-base"
        )}
      />
      <Button
        type="submit"
        size="icon-lg"
        variant={text.trim() ? "default" : "secondary"}
        className="size-10 rounded-xl mobile:size-11"
        aria-label="할 일 추가"
        disabled={pending || !text.trim()}
      >
        <ArrowUpIcon aria-hidden="true" />
      </Button>
    </form>
  )
}
