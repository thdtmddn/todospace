import type { ReactNode } from "react"
import { cn } from "cn"

/** 스크롤해도 위에 붙는 목록 묶음의 제목 */
export function SectionHeader({
  title,
  count,
  tone = "default",
  action,
}: {
  title: string
  count: number
  tone?: "default" | "destructive"
  action?: ReactNode
}) {
  return (
    <div className="sticky top-0 z-10 flex min-h-9 items-center gap-2 border-b border-border bg-background px-4">
      <h2
        className={cn(
          "flex min-w-0 flex-1 items-baseline gap-1.5 text-[13px] font-semibold",
          tone === "destructive" && "text-destructive"
        )}
      >
        <span className="truncate">{title}</span>
        <span className="text-xs font-normal text-muted-foreground tabular-nums">
          {count}
        </span>
      </h2>
      {action}
    </div>
  )
}
