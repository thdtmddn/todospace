"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "cn"

import { PromptInput } from "@/components/home/prompt-input"

/**
 * 홈 아래에 붙은 입력창. 한 줄이다가 누르면 첨부·입력 모드·전송이 있는 큰 입력창이
 * 된다. 부모는 relative여야 한다(펼치면 그 영역을 어둡게 덮는다).
 */
export function HomeComposer() {
  const [expanded, setExpanded] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  const collapse = () => {
    setExpanded(false)
    const active = document.activeElement
    if (active instanceof HTMLElement && boxRef.current?.contains(active)) {
      active.blur()
    }
  }

  // 접으면 적어 둔 글의 첫 줄부터 보인다.
  useLayoutEffect(() => {
    if (expanded) return
    const textarea = boxRef.current?.querySelector("textarea")
    if (textarea) textarea.scrollTop = 0
  }, [expanded])

  // 다른 화면에 갔다 오면 접힌 채로 보인다.
  useLayoutEffect(() => () => setExpanded(false), [])

  return (
    <>
      {expanded ? (
        <button
          type="button"
          aria-label="입력창 닫기"
          className="absolute inset-0 z-20 bg-black/40"
          onClick={collapse}
        />
      ) : null}
      <div
        ref={boxRef}
        className={cn(
          "relative z-30 shrink-0 border-t bg-background px-4 py-2",
          // 줄 높이를 칸 높이에 맞춰 둘째 줄이 반쯤 비치지 않게 한다.
          !expanded && "[&_textarea]:py-0 [&_textarea]:leading-11"
        )}
      >
        <PromptInput
          compact={!expanded}
          submitOnEnter={false}
          placeholder="할 일이나 프로젝트를 입력하세요"
          onFocus={() => setExpanded(true)}
          onSubmitted={collapse}
        />
      </div>
    </>
  )
}
