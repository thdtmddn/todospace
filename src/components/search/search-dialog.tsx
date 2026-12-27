"use client"

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react"
import { cn } from "cn"
import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { CheckIcon, FolderKanbanIcon, SearchIcon } from "lucide-react"

import { fetchTaskRecords } from "@/lib/calendar-tasks"
import { parseDateKey } from "@/lib/date-key"
import { fetchProjects } from "@/lib/projects"
import { searchProjects, searchTasks, toSearchWords } from "@/lib/search"
import { createClient } from "@/lib/supabase/client"
import { TASK_STATUS_LABEL, type TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"
import { Badge } from "@/components/reui/badge"
import { TASK_STATUS_COLOR_CLASS_NAME } from "@/components/task-status-checkbox"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"

const PROJECT_LIMIT = 5
const TASK_LIMIT = 20
const LIST_ID = "search-results"

type SearchData =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; tasks: TaskRecord[]; projects: ProjectItem[] }

function optionId(index: number) {
  return `search-option-${index}`
}

function formatDate(dateKey: string | null) {
  if (!dateKey) return "날짜 없음"
  const date = parseDateKey(dateKey)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return format(date, sameYear ? "M월 d일 (EEE)" : "yyyy년 M월 d일 (EEE)", {
    locale: ko,
  })
}

interface SearchDialogProps {
  open: boolean
  /** 펼쳐지기 시작할 자리. 없으면 제자리에서 펼쳐진다. */
  origin: DOMRect | null
  onOpenChange: (open: boolean) => void
  onSelectTask: (task: TaskRecord, projects: ProjectItem[]) => void
  onSelectProject: (project: ProjectItem) => void
}

/** globals.css의 search-unfold가 쓰는 출발 위치와 크기 */
function originStyle(origin: DOMRect | null) {
  if (!origin) return undefined
  return {
    "--search-x": `${origin.x}px`,
    "--search-y": `${origin.y}px`,
    "--search-w": `${origin.width}px`,
    "--search-h": `${origin.height}px`,
  } as CSSProperties
}

export function SearchDialog({
  open,
  origin,
  onOpenChange,
  ...props
}: SearchDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-search=""
        showCloseButton={false}
        // autoFocus를 쓰면 닫을 때 돌아갈 자리를 잃는다.
        initialFocus={inputRef}
        style={originStyle(origin)}
        overlayClassName="bg-black/50 duration-300 ease-in-out backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
        className="top-[10vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">검색</DialogTitle>
        <DialogDescription className="sr-only">
          작업과 프로젝트를 찾아 엽니다.
        </DialogDescription>
        {/* 열 때마다 새로 마운트되어 최신 데이터를 읽는다. */}
        <SearchPanel inputRef={inputRef} {...props} />
      </DialogContent>
    </Dialog>
  )
}

/** 검색 입력과 결과. 모바일은 fullScreen으로 화면 전체를 쓴다. */
export function SearchPanel({
  inputRef,
  onSelectTask,
  onSelectProject,
  fullScreen = false,
  leading,
}: Pick<SearchDialogProps, "onSelectTask" | "onSelectProject"> & {
  inputRef: Ref<HTMLInputElement>
  fullScreen?: boolean
  /** 돋보기 자리에 대신 둘 것(뒤로 버튼 등) */
  leading?: ReactNode
}) {
  const [data, setData] = useState<SearchData>({ status: "loading" })
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    let cancelled = false
    const client = createClient()
    Promise.all([fetchTaskRecords(client), fetchProjects(client)]).then(
      ([tasks, projects]) => {
        if (!cancelled) setData({ status: "ready", tasks, projects })
      },
      () => {
        if (!cancelled) setData({ status: "error" })
      }
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  const words = toSearchWords(query)
  const projects = data.status === "ready" ? data.projects : []
  const matchedProjects = searchProjects(projects, words)
  const matchedTasks = searchTasks(
    data.status === "ready" ? data.tasks : [],
    words
  )
  const shownProjects = matchedProjects.slice(0, PROJECT_LIMIT)
  const shownTasks = matchedTasks.slice(0, TASK_LIMIT)
  const optionCount = shownProjects.length + shownTasks.length
  const active = Math.min(activeIndex, optionCount - 1)
  const hiddenCount =
    matchedProjects.length + matchedTasks.length - optionCount

  const select = (index: number) => {
    if (index < shownProjects.length) {
      onSelectProject(shownProjects[index])
      return
    }
    const result = shownTasks[index - shownProjects.length]
    if (result) onSelectTask(result.task, projects)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중의 Enter와 방향키는 입력기가 쓴다.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (optionCount === 0) return

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      const next = (active + step + optionCount) % optionCount
      setActiveIndex(next)
      document
        .getElementById(optionId(next))
        ?.scrollIntoView({ block: "nearest" })
    } else if (event.key === "Enter") {
      event.preventDefault()
      select(active)
    }
  }

  const option = (index: number, children: ReactNode) => (
    <div
      id={optionId(index)}
      role="option"
      aria-selected={index === active}
      onMouseMove={() => setActiveIndex(index)}
      onClick={() => select(index)}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2",
        fullScreen && "min-h-12",
        index === active && "bg-accent text-accent-foreground"
      )}
    >
      {children}
    </div>
  )

  return (
    <div
      className={cn("flex min-w-0 flex-col", fullScreen && "min-h-0 flex-1")}
    >
      <div
        className={cn(
          "flex items-center gap-2 border-b px-4",
          fullScreen && "shrink-0"
        )}
      >
        {leading ?? (
          <SearchIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="검색"
          aria-expanded={optionCount > 0}
          aria-controls={LIST_ID}
          aria-activedescendant={
            optionCount > 0 ? optionId(active) : undefined
          }
          autoComplete="off"
          value={query}
          placeholder="작업 제목·메모·하위 작업, 프로젝트 이름"
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground",
            !fullScreen && "md:text-sm"
          )}
        />
      </div>

      <div
        className={cn(
          "overflow-y-auto p-1.5",
          fullScreen
            ? "min-h-0 flex-1 overscroll-contain"
            : "max-h-[min(24rem,60vh)]"
        )}
      >
        {data.status === "loading" ? (
          <div role="status" aria-label="불러오는 중" className="grid gap-2 p-1.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : data.status === "error" ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 py-8 text-muted-foreground"
          >
            <p>검색할 내용을 불러오지 못했습니다.</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setData({ status: "loading" })
                setAttempt((current) => current + 1)
              }}
            >
              다시 시도
            </Button>
          </div>
        ) : optionCount === 0 ? (
          <p role="status" className="py-8 text-center text-muted-foreground">
            {words.length === 0 ? "검색어를 입력하세요." : "검색 결과가 없습니다."}
          </p>
        ) : null}

        <div id={LIST_ID} role="listbox" aria-label="검색 결과">
          {shownProjects.length > 0 ? (
            <div role="group" aria-label="프로젝트">
              <p
                aria-hidden="true"
                className="px-3 py-1.5 text-xs text-muted-foreground"
              >
                프로젝트
              </p>
              {shownProjects.map((project, index) => (
                <div key={project.id}>
                  {option(
                    index,
                    <>
                      <FolderKanbanIcon
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">
                        {project.name}
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          {shownTasks.length > 0 ? (
            <div role="group" aria-label="작업">
              <p
                aria-hidden="true"
                className="px-3 py-1.5 text-xs text-muted-foreground"
              >
                작업
              </p>
              {shownTasks.map(({ task, snippets }, index) => (
                <div key={task.id}>
                  {option(
                    shownProjects.length + index,
                    <>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "truncate font-medium",
                            task.status === "done" &&
                              "text-muted-foreground line-through"
                          )}
                        >
                          {task.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {task.projectName ? `${task.projectName} · ` : ""}
                          {formatDate(task.scheduledDate)}
                        </p>
                        {snippets.map((snippet) => (
                          <p
                            key={snippet.label}
                            className="truncate text-xs text-muted-foreground"
                          >
                            {snippet.label}: {snippet.text}
                          </p>
                        ))}
                      </div>
                      {/* 카드와 같이 '미완료'·'완료' 배지는 두지 않는다. */}
                      {task.status === "done" ? (
                        <>
                          <CheckIcon
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span className="sr-only">완료</span>
                        </>
                      ) : task.status === "todo" ? null : (
                        <Badge
                          variant="outline"
                          className={TASK_STATUS_COLOR_CLASS_NAME[task.status]}
                        >
                          {TASK_STATUS_LABEL[task.status]}
                        </Badge>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {hiddenCount > 0 ? (
          <p role="status" className="px-3 py-2 text-xs text-muted-foreground">
            결과가 {hiddenCount}개 더 있습니다. 검색어를 더 입력해 주세요.
          </p>
        ) : null}
      </div>
    </div>
  )
}
