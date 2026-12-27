"use client"

import { useState } from "react"
import {
  addDays,
  format,
  isSameDay,
  isWeekend,
  nextMonday,
  nextSaturday,
  startOfDay,
} from "date-fns"
import { ko } from "date-fns/locale"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"

function getQuickDates() {
  const today = startOfDay(new Date())
  return [
    { label: "오늘", date: today },
    { label: "내일", date: addDays(today, 1) },
    {
      label: "이번 주말",
      date: isWeekend(today) ? today : nextSaturday(today),
    },
    { label: "다음 주", date: nextMonday(today) },
  ]
}

interface DatePickerPanelProps {
  value: Date | null
  onChange: (date: Date | null) => void
  /** 값을 지우는 버튼의 글 */
  clearLabel: string
}

/** 빠른 날짜, 지우기 버튼, 작은 달력. 날짜와 마감일이 함께 쓴다. */
export function DatePickerPanel({
  value,
  onChange,
  clearLabel,
}: DatePickerPanelProps) {
  const [month, setMonth] = useState<Date>(() => value ?? new Date())

  const select = (date: Date | null) => {
    onChange(date ? startOfDay(date) : null)
    if (date) setMonth(date)
  }

  return (
    <>
      <div className="grid grid-cols-4 gap-1.5">
        {getQuickDates().map((quick) => {
          const selected = value !== null && isSameDay(quick.date, value)
          return (
            <Button
              key={quick.label}
              type="button"
              variant={selected ? "default" : "secondary"}
              aria-pressed={selected}
              className="h-13 flex-col gap-0.5 px-0"
              onClick={() => select(quick.date)}
            >
              <span className="text-[13px] font-semibold">{quick.label}</span>
              <span className="text-xs font-normal opacity-70">
                {format(quick.date, "d일 EEE", { locale: ko })}
              </span>
            </Button>
          )
        })}
      </div>
      <Button
        type="button"
        variant={value ? "secondary" : "default"}
        aria-pressed={value === null}
        size="lg"
        onClick={() => select(null)}
      >
        {clearLabel}
      </Button>
      <Calendar
        mode="single"
        required
        className="mx-auto w-full max-w-xs bg-transparent p-0"
        classNames={{ root: "w-full" }}
        selected={value ?? undefined}
        month={month}
        onMonthChange={setMonth}
        onSelect={select}
        locale={ko}
      />
    </>
  )
}
