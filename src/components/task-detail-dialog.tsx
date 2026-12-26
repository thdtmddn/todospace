"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameDay,
  isSameYear,
  isWeekend,
  nextMonday,
  nextSaturday,
  startOfDay,
} from "date-fns"
import { ko } from "date-fns/locale"
import { cn } from "cn"
import {
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { NEW_TASK_DRAFT_ID } from "@/lib/calendar-tasks"
import {
  addChildSubtask,
  addRootSubtask,
  countSubtasks,
  createSubtaskItem,
  normalizeSubtasksForSave,
  removeSubtask,
  updateSubtask,
} from "@/lib/subtasks"
import {
  MAX_SUBTASK_DEPTH,
  type CalendarTaskData,
  type SubtaskItem,
  type TaskStatus,
} from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

/** "12월 28일 월요일". 올해가 아니면 연도를 붙인다. */
function formatTaskDate(date: Date) {
  return format(
    date,
    isSameYear(date, new Date()) ? "M월 d일 EEEE" : "yyyy년 M월 d일 EEEE",
    { locale: ko }
  )
}

/** "오늘", "내일", "3일 뒤", "2일 지남" */
function formatRelativeDay(diff: number) {
  if (diff === 0) return "오늘"
  if (diff === 1) return "내일"
  return diff > 0 ? `${diff}일 뒤` : `${-diff}일 지남`
}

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

export interface TaskDetailSavePayload {
  id: string
  title: string
  /** null이면 날짜 없음 */
  date: Date | null
  status: TaskStatus
  projectId: string | null
  projectName?: string
  description: string
  subtasks: SubtaskItem[]
}

interface SubtaskRowProps {
  item: SubtaskItem
  depth: number
  parentId: string | null
  autoFocusId: string | null
  expandedIds: Record<string, boolean>
  onToggleExpand: (id: string, open: boolean) => void
  onUpdateSubtask: (
    id: string,
    patch: Partial<Pick<SubtaskItem, "title" | "status">>
  ) => void
  onAddChildSubtask: (parentId: string) => void
  onAddSiblingSubtask: (parentId: string | null) => void
  onRemoveSubtask: (id: string) => void
}

function SubtaskRow({
  item,
  depth,
  parentId,
  autoFocusId,
  expandedIds,
  onToggleExpand,
  onUpdateSubtask,
  onAddChildSubtask,
  onAddSiblingSubtask,
  onRemoveSubtask,
}: SubtaskRowProps) {
  const hasChildren = item.children.length > 0
  const isExpanded = expandedIds[item.id] ?? true
  const isDone = item.status === "done"
  const canAddChild = depth < MAX_SUBTASK_DEPTH

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key === "Enter" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      onAddSiblingSubtask(parentId)
    }
  }

  return (
    <Collapsible
      open={isExpanded}
      onOpenChange={(open) => onToggleExpand(item.id, open)}
    >
      <div className="flex min-h-11 items-center gap-2 border-b border-border/60">
        <TaskStatusCheckbox
          status={item.status}
          taskTitle={item.title || `${depth}단계 하위 작업`}
          onStatusChange={(nextStatus) =>
            onUpdateSubtask(item.id, { status: nextStatus })
          }
        />

        <Input
          value={item.title}
          onChange={(event) =>
            onUpdateSubtask(item.id, { title: event.target.value })
          }
          onKeyDown={handleTitleKeyDown}
          autoFocus={item.id === autoFocusId}
          placeholder={`${depth}단계 하위 작업 입력...`}
          aria-label={`${depth}단계 하위 작업 제목`}
          className={cn(
            "h-8 min-w-0 flex-1 border-0 bg-transparent px-1.5 text-sm shadow-none focus-visible:ring-1 focus-visible:ring-ring/40 dark:bg-transparent",
            isDone && "text-muted-foreground line-through"
          )}
        />

        <div className="flex shrink-0 items-center gap-0.5">
          {hasChildren ? (
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={
                    isExpanded ? "하위 작업 접기" : "하위 작업 펼치기"
                  }
                />
              }
            >
              <ChevronRightIcon
                aria-hidden="true"
                className={cn(
                  "transition-transform duration-150",
                  isExpanded && "rotate-90"
                )}
              />
            </CollapsibleTrigger>
          ) : null}

          {canAddChild ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`${depth + 1}단계 하위 작업 추가`}
                    onClick={() => onAddChildSubtask(item.id)}
                  />
                }
              >
                <PlusIcon aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent side="top">
                {depth + 1}단계 하위 작업 추가 ({depth + 1}/{MAX_SUBTASK_DEPTH})
              </TooltipContent>
            </Tooltip>
          ) : (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    className="inline-flex"
                    tabIndex={0}
                    aria-label="최대 5단계 도달"
                  />
                }
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled
                  aria-label="최대 5단계 도달"
                >
                  <PlusIcon aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                최대 {MAX_SUBTASK_DEPTH}단계까지 하위 작업을 추가할 수 있습니다
              </TooltipContent>
            </Tooltip>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="하위 작업 삭제"
            onClick={() => onRemoveSubtask(item.id)}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </div>

      {hasChildren ? (
        <CollapsibleContent>
          <div className="ml-2 flex flex-col border-l border-border/60 pl-4">
            {item.children.map((child) => (
              <SubtaskRow
                key={child.id}
                item={child}
                depth={depth + 1}
                parentId={item.id}
                autoFocusId={autoFocusId}
                expandedIds={expandedIds}
                onToggleExpand={onToggleExpand}
                onUpdateSubtask={onUpdateSubtask}
                onAddChildSubtask={onAddChildSubtask}
                onAddSiblingSubtask={onAddSiblingSubtask}
                onRemoveSubtask={onRemoveSubtask}
              />
            ))}
          </div>
        </CollapsibleContent>
      ) : null}
    </Collapsible>
  )
}

interface PropertySectionProps {
  label: string
  icon: ReactNode
  /** 값이 없으면 + 버튼만 보인다. */
  value: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}

/** 오른쪽 열의 속성 한 칸. 누르면 그 자리에서 선택지가 펼쳐진다. */
function PropertySection({
  label,
  icon,
  value,
  open,
  onOpenChange,
  children,
}: PropertySectionProps) {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className="border-b border-border/60"
    >
      <CollapsibleTrigger
        render={
          <button
            type="button"
            className="my-1 flex w-full flex-col gap-0.5 rounded-lg p-3 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        }
      >
        <span className="flex min-h-6 items-center justify-between text-[13px] font-medium text-muted-foreground">
          {label}
          {value ? null : (
            <PlusIcon
              aria-hidden="true"
              className={cn("size-4.5", open && "rotate-45")}
            />
          )}
        </span>
        {value ? (
          <span className="flex min-h-7 items-center gap-3">
            {icon}
            <span className="min-w-0 flex-1 text-[15px] font-semibold">
              {value}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                "size-4.5 shrink-0 text-muted-foreground",
                open && "rotate-180"
              )}
            />
          </span>
        ) : null}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="flex flex-col gap-2.5 px-2 pt-0.5 pb-4">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

interface TaskDetailFormProps {
  task: CalendarEvent<CalendarTaskData>
  projects: ProjectItem[]
  onSave: (payload: TaskDetailSavePayload) => void
  onClose: () => void
}

function TaskDetailForm({
  task,
  projects,
  onSave,
  onClose,
}: TaskDetailFormProps) {
  const [draftTitle, setDraftTitle] = useState(task.title)
  const [draftStatus, setDraftStatus] = useState<TaskStatus>(
    task.data?.status ?? "todo"
  )
  const [draftDate, setDraftDate] = useState<Date | null>(() =>
    task.data?.unscheduled ? null : startOfDay(task.start)
  )
  const [calendarMonth, setCalendarMonth] = useState<Date>(
    () => draftDate ?? new Date()
  )
  const [draftProjectId, setDraftProjectId] = useState<string | null>(() => {
    if (task.data?.projectId !== undefined) {
      return task.data.projectId
    }
    if (task.data?.projectName) {
      return (
        projects.find((project) => project.name === task.data?.projectName)
          ?.id ?? null
      )
    }
    return null
  })
  const selectedProject = useMemo(
    () => projects.find((project) => project.id === draftProjectId),
    [projects, draftProjectId]
  )
  const [draftSubtasks, setDraftSubtasks] = useState<SubtaskItem[]>(
    task.data?.subtasks ?? []
  )
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [autoFocusId, setAutoFocusId] = useState<string | null>(null)
  const [draftDescription, setDraftDescription] = useState(
    task.data?.description ?? ""
  )
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("")
  const [openPanel, setOpenPanel] = useState<"project" | "date" | null>(null)
  const isNewTask = task.id === NEW_TASK_DRAFT_ID
  const saveLabel = isNewTask ? "작업 추가" : "저장"
  const dayDiff = draftDate
    ? differenceInCalendarDays(draftDate, new Date())
    : 0
  const isDone = draftStatus === "done"

  const subtaskCounts = useMemo(
    () => countSubtasks(draftSubtasks),
    [draftSubtasks]
  )

  const handleAddRootSubtask = () => {
    const newItem = createSubtaskItem(crypto.randomUUID())
    setDraftSubtasks((current) => addRootSubtask(current, newItem))
    setAutoFocusId(newItem.id)
  }

  const handleAddChildSubtask = (parentId: string) => {
    const newItem = createSubtaskItem(crypto.randomUUID())
    setDraftSubtasks((current) => addChildSubtask(current, parentId, newItem))
    setExpandedIds((current) => ({ ...current, [parentId]: true }))
    setAutoFocusId(newItem.id)
  }

  const handleAddSiblingSubtask = (parentId: string | null) => {
    if (parentId === null) {
      handleAddRootSubtask()
      return
    }
    handleAddChildSubtask(parentId)
  }

  const handleUpdateSubtask = (
    targetId: string,
    patch: Partial<Pick<SubtaskItem, "title" | "status">>
  ) => {
    setDraftSubtasks((current) => updateSubtask(current, targetId, patch))
  }

  const handleRemoveSubtask = (targetId: string) => {
    setDraftSubtasks((current) => removeSubtask(current, targetId))
  }

  const handleToggleExpand = (id: string, open: boolean) => {
    setExpandedIds((current) => ({ ...current, [id]: open }))
  }

  /** 아래 입력칸에 적은 내용을 새 하위 작업으로 붙인 목록 */
  const withNewSubtask = useCallback(
    (items: SubtaskItem[]) => {
      const title = newSubtaskTitle.trim()
      if (!title) return items
      return addRootSubtask(items, {
        ...createSubtaskItem(crypto.randomUUID()),
        title,
      })
    },
    [newSubtaskTitle]
  )

  const handleSubmitNewSubtask = () => {
    setDraftSubtasks(withNewSubtask(draftSubtasks))
    setNewSubtaskTitle("")
  }

  const handleNewSubtaskKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key === "Enter" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      handleSubmitNewSubtask()
    }
  }

  const handleSelectDate = (date: Date | null) => {
    setDraftDate(date ? startOfDay(date) : null)
    if (date) setCalendarMonth(date)
  }

  const handleSave = useCallback(() => {
    onSave({
      id: task.id,
      title: draftTitle.trim() || task.title,
      date: draftDate && startOfDay(draftDate),
      status: draftStatus,
      projectId: draftProjectId,
      projectName: selectedProject?.name,
      description: draftDescription,
      subtasks: normalizeSubtasksForSave(withNewSubtask(draftSubtasks)),
    })
    onClose()
  }, [
    draftDate,
    draftDescription,
    draftProjectId,
    draftStatus,
    draftSubtasks,
    draftTitle,
    onClose,
    onSave,
    selectedProject?.name,
    task.id,
    task.title,
    withNewSubtask,
  ])

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.isComposing) return

      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        handleSave()
        return
      }

      if (event.key === "Escape") {
        // Let an open nested popup (status menu) consume Esc first.
        const hasOpenPopup = document.querySelector(
          '[data-slot="dropdown-menu-content"], [data-slot="dropdown-menu-sub-content"]'
        )
        if (hasOpenPopup) return
        handleSave()
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown, true)
    return () =>
      window.removeEventListener("keydown", handleGlobalKeyDown, true)
  }, [handleSave])

  return (
    <>
      <DialogTitle className="sr-only">
        {draftTitle.trim() || "할 일 상세 설정"}
      </DialogTitle>
      <DialogDescription className="sr-only">
        할 일 제목, 상태, 날짜, 프로젝트, 최대 5단계 하위 작업 및 메모를
        설정합니다.
      </DialogDescription>

      <div className="flex shrink-0 items-center gap-4 border-b border-border/60 py-4 pr-4 pl-7">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <TaskStatusCheckbox
            status={draftStatus}
            taskTitle={draftTitle || "할 일"}
            large
            onStatusChange={setDraftStatus}
          />
          <Input
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            placeholder="무엇을 할까요?"
            aria-label="할 일 제목"
            autoFocus={task.title === ""}
            className={cn(
              "h-auto min-w-0 flex-1 border-0 bg-transparent px-0 py-0.5 text-2xl leading-tight font-semibold tracking-tight shadow-none focus-visible:ring-0 md:text-2xl dark:bg-transparent",
              isDone && "text-muted-foreground line-through"
            )}
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className="size-11 rounded-full text-muted-foreground"
                  aria-label="취소하고 닫기"
                  onClick={onClose}
                />
              }
            >
              <XIcon aria-hidden="true" className="size-5" />
            </TooltipTrigger>
            <TooltipContent side="bottom">취소</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  size="icon-lg"
                  className="size-11 rounded-full"
                  aria-label={saveLabel}
                  disabled={!draftTitle.trim()}
                  onClick={handleSave}
                />
              }
            >
              <CheckIcon aria-hidden="true" className="size-5" />
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {saveLabel} (Ctrl+Enter)
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="flex h-[620px] min-h-0 flex-wrap overflow-y-auto">
        <div className="flex min-w-0 flex-[999_1_400px] flex-col gap-6 px-7 py-6">
          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-medium text-muted-foreground">
              메모
            </span>
            <Textarea
              rows={3}
              value={draftDescription}
              onChange={(event) => setDraftDescription(event.target.value)}
              placeholder="필요한 내용을 적어 두세요"
              className="min-h-20 rounded-xl px-3.5 py-3 leading-relaxed"
            />
          </label>

          <section aria-label="하위 작업" className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[13px] font-medium text-muted-foreground">
              <span>하위 작업</span>
              {subtaskCounts.total > 0 ? (
                <span className="tabular-nums">
                  {subtaskCounts.completed} / {subtaskCounts.total}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col">
              {draftSubtasks.map((item) => (
                <SubtaskRow
                  key={item.id}
                  item={item}
                  depth={1}
                  parentId={null}
                  autoFocusId={autoFocusId}
                  expandedIds={expandedIds}
                  onToggleExpand={handleToggleExpand}
                  onUpdateSubtask={handleUpdateSubtask}
                  onAddChildSubtask={handleAddChildSubtask}
                  onAddSiblingSubtask={handleAddSiblingSubtask}
                  onRemoveSubtask={handleRemoveSubtask}
                />
              ))}
            </div>

            <div className="flex min-h-11 items-center gap-3">
              <PlusIcon
                aria-hidden="true"
                className="size-4.5 shrink-0 text-muted-foreground"
              />
              <Input
                value={newSubtaskTitle}
                onChange={(event) => setNewSubtaskTitle(event.target.value)}
                onKeyDown={handleNewSubtaskKeyDown}
                placeholder="하위 작업 추가"
                aria-label="하위 작업 추가"
                className="h-9 min-w-0 flex-1 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
              {newSubtaskTitle.trim() ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleSubmitNewSubtask}
                >
                  추가
                </Button>
              ) : null}
            </div>
          </section>
        </div>

        <div className="min-w-0 flex-[1_1_312px] bg-background/60 px-4 pt-3 pb-4">
          <PropertySection
            label="프로젝트"
            icon={
              <FolderIcon
                aria-hidden="true"
                className="size-4.5 shrink-0 text-muted-foreground"
              />
            }
            value={
              selectedProject ? (
                <span className="block truncate">{selectedProject.name}</span>
              ) : null
            }
            open={openPanel === "project"}
            onOpenChange={(open) => setOpenPanel(open ? "project" : null)}
          >
            <div
              role="radiogroup"
              aria-label="프로젝트"
              className="flex flex-col gap-0.5"
            >
              {[{ id: null, name: "없음" }, ...projects].map((project) => {
                const selected = (selectedProject?.id ?? null) === project.id
                return (
                  <Button
                    key={project.id ?? "none"}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    variant={selected ? "secondary" : "ghost"}
                    size="lg"
                    className="justify-between"
                    onClick={() => {
                      setDraftProjectId(project.id)
                      setOpenPanel(null)
                    }}
                  >
                    <span className="truncate">{project.name}</span>
                    {selected ? <CheckIcon aria-hidden="true" /> : null}
                  </Button>
                )
              })}
            </div>
          </PropertySection>

          <PropertySection
            label="날짜"
            icon={
              <CalendarIcon
                aria-hidden="true"
                className={cn(
                  "size-4.5 shrink-0",
                  dayDiff < 0 ? "text-destructive" : "text-muted-foreground"
                )}
              />
            }
            value={
              draftDate ? (
                <>
                  {formatTaskDate(draftDate)}
                  <span
                    className={cn(
                      "ml-2 text-[13px] font-normal",
                      dayDiff < 0
                        ? "text-destructive"
                        : "text-muted-foreground"
                    )}
                  >
                    {formatRelativeDay(dayDiff)}
                  </span>
                </>
              ) : null
            }
            open={openPanel === "date"}
            onOpenChange={(open) => setOpenPanel(open ? "date" : null)}
          >
            <div className="grid grid-cols-4 gap-1.5">
              {getQuickDates().map((quick) => {
                const selected =
                  draftDate !== null && isSameDay(quick.date, draftDate)
                return (
                  <Button
                    key={quick.label}
                    type="button"
                    variant={selected ? "default" : "secondary"}
                    aria-pressed={selected}
                    className="h-13 flex-col gap-0.5 px-0"
                    onClick={() => handleSelectDate(quick.date)}
                  >
                    <span className="text-[13px] font-semibold">
                      {quick.label}
                    </span>
                    <span className="text-xs font-normal opacity-70">
                      {format(quick.date, "d일 EEE", { locale: ko })}
                    </span>
                  </Button>
                )
              })}
            </div>
            <Button
              type="button"
              variant={draftDate ? "secondary" : "default"}
              aria-pressed={draftDate === null}
              size="lg"
              onClick={() => handleSelectDate(null)}
            >
              날짜 없음
            </Button>
            <Calendar
              mode="single"
              required
              className="mx-auto w-full max-w-xs bg-transparent p-0"
              classNames={{ root: "w-full" }}
              selected={draftDate ?? undefined}
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              onSelect={(date) => {
                handleSelectDate(date)
                setOpenPanel(null)
              }}
              locale={ko}
            />
          </PropertySection>
        </div>
      </div>
    </>
  )
}

interface TaskDetailDialogProps {
  task: CalendarEvent<CalendarTaskData> | null
  projects: ProjectItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (payload: TaskDetailSavePayload) => void
}

export function TaskDetailDialog({
  task,
  projects,
  open,
  onOpenChange,
  onSave,
}: TaskDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
        className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden rounded-[34px] p-0 sm:max-w-[872px]"
      >
        {task ? (
          <TaskDetailForm
            key={task.id}
            task={task}
            projects={projects}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
