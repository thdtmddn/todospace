import type { ReactNode } from "react"
import Link from "next/link"
import { cn } from "cn"

import { Card, CardContent } from "@/components/ui/card"

const FOCUS_CLASS_NAME =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring/50"

interface ItemCardProps {
  /** 체크박스나 아이콘처럼 제목 왼쪽에 놓는 요소 */
  leading: ReactNode
  title: string
  meta?: ReactNode
  trailing?: ReactNode
  done?: boolean
  href?: string
  onClick?: () => void
  /** 카드의 배경과 테두리를 덮어쓴다. */
  className?: string
}

/** 앱 전체에서 쓰는 목록 카드. 캘린더 작업 카드의 모양을 기준으로 한다. */
export function ItemCard({
  leading,
  title,
  meta,
  trailing,
  done = false,
  href,
  onClick,
  className,
}: ItemCardProps) {
  const card = (
    <Card
      size="sm"
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              if (
                event.target === event.currentTarget &&
                (event.key === "Enter" || event.key === " ")
              ) {
                event.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      className={cn(
        "h-full border border-border ring-0 transition-colors",
        (href || onClick) && "cursor-pointer hover:bg-accent/40",
        onClick && FOCUS_CLASS_NAME,
        className
      )}
    >
      <CardContent className="flex flex-1 items-center gap-3">
        {leading}
        {/* meta가 없어도 카드 높이는 같다. */}
        <div className="flex min-h-9.5 min-w-0 flex-1 flex-col justify-center gap-0.5">
          <span
            title={title}
            className={cn(
              "truncate text-sm font-medium text-foreground",
              done && "text-muted-foreground line-through"
            )}
          >
            {title}
          </span>
          {meta ? (
            <span className="truncate text-xs text-muted-foreground">
              {meta}
            </span>
          ) : null}
        </div>
        {trailing}
      </CardContent>
    </Card>
  )

  return href ? (
    <Link href={href} className={cn("block rounded-xl", FOCUS_CLASS_NAME)}>
      {card}
    </Link>
  ) : (
    card
  )
}
