import type { SupabaseClient } from "@supabase/supabase-js"
import { addDays, startOfDay, startOfWeek, type Day } from "date-fns"

import { formatDateKey } from "@/lib/date-key"
import type { Database } from "@/types/database"

export interface QuickAddItem {
  title: string
  date: Date | null
  /** '까지'가 붙은 날짜(yyyy-MM-dd) */
  dueDate: string | null
}

const RELATIVE_DAYS: Record<string, number> = { 오늘: 0, 내일: 1, 모레: 2 }
const WEEKDAYS = "일월화수목금토"

// 단어 전체가 맞아야 한다. 뒤에는 '까지'/'에'만 붙을 수 있다.
const DATE_WORD = new RegExp(
  "(?<![^\\s(\\[,])" +
    "(?:(?<relative>오늘|내일|모레)" +
    "|(?:(?<week>이번|다음)\\s*주\\s*)?(?<weekday>[일월화수목금토])요일" +
    "|(?<month>\\d{1,2})(?:/|월\\s*)(?<day>\\d{1,2})(?:(?<=월\\s*\\d+)일|(?<=/\\d+)))" +
    "(?<suffix>까지|에)?" +
    "(?![^\\s)\\],.!?])",
  "g"
)

/** 올해 지난 날짜는 내년. 없는 날짜(2/30 등)는 null. */
function monthDay(month: number, day: number, today: Date): Date | null {
  for (const year of [today.getFullYear(), today.getFullYear() + 1]) {
    const date = new Date(year, month - 1, day)
    const exists = date.getMonth() === month - 1 && date.getDate() === day
    if (exists && date >= today) return date
  }
  return null
}

function resolveDate(
  groups: Record<string, string | undefined>,
  today: Date,
  weekStartsOn: Day
): Date | null {
  const { relative, week, weekday, month, day } = groups

  if (relative) return addDays(today, RELATIVE_DAYS[relative])

  if (weekday) {
    const target = WEEKDAYS.indexOf(weekday)
    if (!week) return addDays(today, (target - today.getDay() + 7) % 7)

    const offset = (target - weekStartsOn + 7) % 7
    return addDays(
      startOfWeek(today, { weekStartsOn }),
      offset + (week === "다음" ? 7 : 0)
    )
  }

  return monthDay(Number(month), Number(day), today)
}

function parseLine(line: string, today: Date, weekStartsOn: Day): QuickAddItem {
  let date: Date | null = null
  let dueDate: string | null = null
  const used: { start: number; end: number }[] = []

  // '까지'는 마감일, 아니면 예정일. 종류마다 처음 것만 쓰고 나머지는 제목에 남긴다.
  for (const match of line.matchAll(DATE_WORD)) {
    const isDue = match.groups?.suffix === "까지"
    if (isDue ? dueDate !== null : date !== null) continue

    const found = resolveDate(match.groups ?? {}, today, weekStartsOn)
    if (!found) continue

    if (isDue) dueDate = formatDateKey(found)
    else date = found
    used.push({ start: match.index, end: match.index + match[0].length })
  }

  if (used.length === 0) return { title: line, date, dueDate }

  const rest = used
    .reduceRight(
      (text, { start, end }) => `${text.slice(0, start)} ${text.slice(end)}`,
      line
    )
    .replace(/\s+/g, " ")
    .replace(/^[\s,.]+|[\s,]+$/g, "")

  return {
    title: /[\p{L}\p{N}]/u.test(rest) ? rest : line,
    date,
    dueDate,
  }
}

/** 빈 줄이 아닌 줄마다 작업 하나. weekStartsOn은 캘린더의 주 시작 요일. */
export function parseQuickAdd(
  text: string,
  today: Date,
  weekStartsOn: Day
): QuickAddItem[] {
  const base = startOfDay(today)

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => parseLine(line, base, weekStartsOn))
}

/** 여러 작업을 한 번의 요청으로 만든다. */
export async function createTasks(
  supabase: SupabaseClient<Database>,
  items: QuickAddItem[],
  projectId: string | null = null
): Promise<void> {
  if (items.length === 0) return

  // 한 번에 넣으면 생성 시각이 같아지므로 1ms씩 벌려 입력 순서를 남긴다.
  const now = Date.now()
  const { error } = await supabase.from("tasks").insert(
    items.map((item, index) => ({
      title: item.title,
      scheduled_date: item.date ? formatDateKey(item.date) : null,
      due_date: item.dueDate,
      project_id: projectId,
      created_at: new Date(now + index).toISOString(),
    }))
  )

  if (error) {
    throw error
  }
}
