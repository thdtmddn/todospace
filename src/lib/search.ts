import { sortTasks } from "@/lib/task-lists"
import type { SubtaskItem, TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

/** 메모·하위 작업에서 찾았을 때 보여줄 조각 */
export interface SearchSnippet {
  label: "하위 작업" | "메모"
  text: string
}

export interface TaskSearchResult {
  task: TaskRecord
  snippets: SearchSnippet[]
}

const SNIPPET_BEFORE = 20
const SNIPPET_AFTER = 40

/** 대소문자·공백·유니코드 조합 방식을 무시하고 비교하기 위한 값 */
function normalize(text: string) {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, "")
}

export function toSearchWords(query: string): string[] {
  return query.split(/\s+/).map(normalize).filter(Boolean)
}

function flattenTitles(items: SubtaskItem[]): string[] {
  return items.flatMap((item) => [item.title, ...flattenTitles(item.children)])
}

/** 처음 일치한 낱말 주변을 원문에서 잘라낸다. */
function excerpt(text: string, words: string[]) {
  const source = text.normalize("NFC")
  // normalize()한 문자열의 각 위치가 원문의 어디인지 기록한다.
  const positions: number[] = []
  let compact = ""
  for (let index = 0; index < source.length; index += 1) {
    if (/\s/.test(source[index])) continue
    for (const unit of source[index].toLowerCase()) {
      compact += unit
      positions.push(index)
    }
  }

  const found = words
    .map((word) => compact.indexOf(word))
    .filter((position) => position >= 0)
  const at = found.length > 0 ? positions[Math.min(...found)] : 0
  const start = Math.max(0, at - SNIPPET_BEFORE)
  const end = Math.min(source.length, at + SNIPPET_AFTER)
  const piece = source.slice(start, end).replace(/\s+/g, " ").trim()

  return `${start > 0 ? "…" : ""}${piece}${end < source.length ? "…" : ""}`
}

/** 제목·메모·하위 작업 제목에 모든 낱말이 있는 작업. 미완료 먼저. */
export function searchTasks(
  tasks: readonly TaskRecord[],
  words: string[]
): TaskSearchResult[] {
  if (words.length === 0) return []

  return sortTasks(tasks).flatMap((task) => {
    const title = normalize(task.title)
    const memo = normalize(task.description)
    const subtasks = flattenTitles(task.subtasks)
    const fields = [title, memo, ...subtasks.map(normalize)]
    if (!words.every((word) => fields.some((field) => field.includes(word)))) {
      return []
    }

    // 제목에 없는 낱말이 어디에서 나왔는지 보여준다.
    const missing = words.filter((word) => !title.includes(word))
    const snippets: SearchSnippet[] = []
    const subtask = subtasks.find((item) =>
      missing.some((word) => normalize(item).includes(word))
    )
    if (subtask) snippets.push({ label: "하위 작업", text: subtask })
    if (missing.some((word) => memo.includes(word))) {
      snippets.push({
        label: "메모",
        text: excerpt(task.description, missing),
      })
    }

    return [{ task, snippets }]
  })
}

export function searchProjects(
  projects: readonly ProjectItem[],
  words: string[]
): ProjectItem[] {
  if (words.length === 0) return []

  return projects.filter((project) => {
    const name = normalize(project.name)
    return words.every((word) => name.includes(word))
  })
}
