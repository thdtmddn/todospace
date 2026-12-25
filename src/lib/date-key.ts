import { format, startOfDay } from "date-fns"

export function formatDateKey(date: Date): string {
  return format(startOfDay(date), "yyyy-MM-dd")
}

export function parseDateKey(dateKey: string): Date {
  const [yearStr, monthStr, dayStr] = dateKey.split("-")
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return startOfDay(new Date())
  }

  return new Date(year, month - 1, day)
}
