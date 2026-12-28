import { cn } from "cn"

import { Badge } from "@/components/reui/badge"

export function CalendarListHeading({
  title,
  count,
  destructive = false,
  className,
}: {
  title: string
  count: number
  destructive?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex items-center gap-2 px-1", className)}>
      <h3
        className={cn(
          "text-sm font-semibold tracking-tight",
          destructive ? "text-destructive" : "text-foreground"
        )}
      >
        {title}
      </h3>
      <Badge variant="outline">{count}</Badge>
    </div>
  )
}
