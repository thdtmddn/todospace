import type { CSSProperties } from "react"
import { format, isSameMonth, isSameYear, subMilliseconds } from "date-fns"

import type { EventCalendarI18nOverrides } from "@/components/reui/event-calendar/event-calendar-i18n"

/** "2026년 12월 6일 - 12일". 달이나 해가 다르면 뒤쪽에도 붙인다. */
function formatWeekTitle(start: Date, end: Date) {
  const endFormat = !isSameYear(start, end)
    ? "yyyy년 M월 d일"
    : !isSameMonth(start, end)
      ? "M월 d일"
      : "d일"
  return `${format(start, "yyyy년 M월 d일")} - ${format(end, endFormat)}`
}

export const CALENDAR_I18N: EventCalendarI18nOverrides = {
  // 보기는 월간과 주간뿐이다.
  functions: {
    formatTitle: (view, { date, activeRange }) =>
      view === "week"
        ? formatWeekTitle(
            activeRange.start,
            subMilliseconds(activeRange.end, 1)
          )
        : format(date, "yyyy년 M월"),
  },
  labels: {
    today: "오늘",
    previous: "이전",
    next: "다음",
    addEvent: "할 일 추가",
    allDay: "종일",
    more: (count) => `+${count}개 더보기`,
    noEvents: "예정된 할 일이 없습니다",
    loading: "불러오는 중",
    event: "할 일",
    events: (count) => `할 일 ${count}개`,
    selectView: "보기 선택",
    goToDate: "날짜 이동",
    dropNotAllowed: "여기에 놓을 수 없습니다",
    continues: "계속됨",
  },
  viewNames: {
    month: "월간",
    week: "주간",
    day: "일간",
    days: (count) => `${count}일`,
    agenda: "일정",
    resource: "리소스",
  },
  formats: {
    dayTitle: "yyyy년 M월 d일 EEEE",
    monthDayHeader: "EEE",
    monthDayHeaderNarrow: "EEEEE",
    moreDayHeader: "M월 d일 EEEE",
  },
}

export const CALENDAR_CLASS_NAMES = {
  monthCell: "flex-col-reverse cursor-pointer",
  monthCellFooter: "h-7 shrink-0 items-center justify-start px-2 pt-1 pb-0.5",
  monthCellContent: "pt-0.5 pb-1",
  monthBarOverlay: "top-7 pt-0.5",
  event:
    "rounded-md bg-background/80 text-card-foreground inset-ring inset-ring-border hover:bg-accent/70 dark:bg-background/70 dark:hover:bg-accent/70 data-selected:bg-accent data-selected:inset-ring-ring/50 px-1.5 py-0.5",
}

export const CALENDAR_STYLE = {
  "--ec-month-bar-h": "1.5rem",
} as CSSProperties
