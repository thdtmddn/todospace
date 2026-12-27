import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isSameYear,
  startOfMonth,
  startOfWeek,
} from "date-fns"

export type CalendarSpan = "month" | "week"

/** 일요일부터. 월간은 그 달을 덮는 4~6주, 주간은 7일. */
export function getGridDays(anchor: Date, span: CalendarSpan): Date[] {
  const first = span === "month" ? startOfMonth(anchor) : anchor
  const last = span === "month" ? endOfMonth(anchor) : anchor
  return eachDayOfInterval({
    start: startOfWeek(first),
    end: endOfWeek(last),
  })
}

export function shiftAnchor(
  anchor: Date,
  span: CalendarSpan,
  step: 1 | -1
): Date {
  return span === "month" ? addMonths(anchor, step) : addWeeks(anchor, step)
}

/** "2026년 12월 6일 - 12일". 달이나 해가 다르면 뒤쪽에도 붙인다. PC와 같다. */
export function formatWeekTitle(anchor: Date): [start: string, end: string] {
  const start = startOfWeek(anchor)
  const end = addDays(start, 6)
  const endFormat = !isSameYear(start, end)
    ? "yyyy년 M월 d일"
    : !isSameMonth(start, end)
      ? "M월 d일"
      : "d일"
  return [`${format(start, "yyyy년 M월 d일")} -`, format(end, endFormat)]
}
