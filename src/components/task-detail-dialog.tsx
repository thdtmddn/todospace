"use client"

import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from "react"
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
  ChevronRightIcon,
  FolderIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/reui/badge"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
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

const NO_PROJECT_VALUE = "__none__"

const RELATIVE_DAY_LABEL: Record<number, string> = {
  [-1]: "어제",
  0: "오늘",
  1: "내일",
}

/** "오늘 · 12월 26일", "1월 4일 (월)"처럼 읽기 쉬운 날짜 표시 */
function formatTaskDate(date: Date) {
  const today = new Date()
  const day = format(
    date,
    isSameYear(date, today) ? "M월 d일" : "yyyy년 M월 d일",
    { locale: ko }
  )
  const relative = RELATIVE_DAY_LABEL[differenceInCalendarDays(date, today)]
  return relative
    ? `${relative} · ${day}`
    : `${day} (${format(date, "EEE", { locale: ko })})`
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
  date: Date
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
      <div className="group/subtask flex items-center gap-1.5 rounded-lg px-1 py-1 transition-colors hover:bg-muted/50">
        {hasChildren ? (
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={isExpanded ? "하위 작업 접기" : "하위 작업 펼치기"}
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
        ) : (
          <span className="size-6 shrink-0" aria-hidden="true" />
        )}

        <TaskStatusCheckbox
          status={item.status}
          taskTitle={item.title || `${depth}단계 하위 작업`}
          compact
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
            "h-7 min-w-0 flex-1 border-0 bg-transparent px-1.5 text-sm shadow-none focus-visible:ring-1 focus-visible:ring-ring/40 dark:bg-transparent",
            isDone && "text-muted-foreground line-through"
          )}
        />

        <div className="flex shrink-0 items-center gap-0.5">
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
          <div className="ml-3 flex flex-col gap-0.5 border-l border-border/60 pl-2">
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
  const [draftDate, setDraftDate] = useState<Date>(() => startOfDay(task.start))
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
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)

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

  const handleSave = useCallback(() => {
    onSave({
      id: task.id,
      title: draftTitle.trim() || task.title,
      date: startOfDay(draftDate),
      status: draftStatus,
      projectId: draftProjectId,
      projectName: selectedProject?.name,
      description: task.data?.description ?? "",
      subtasks: normalizeSubtasksForSave(draftSubtasks),
    })
    onClose()
  }, [
    draftDate,
    draftProjectId,
    draftStatus,
    draftSubtasks,
    draftTitle,
    onClose,
    onSave,
    selectedProject?.name,
    task.data?.description,
    task.id,
    task.title,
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
        // Let an open nested popup (menu, date picker) consume Esc first.
        const hasOpenPopup = document.querySelector(
          '[data-slot="dropdown-menu-content"], [data-slot="dropdown-menu-sub-content"], [data-slot="popover-content"]'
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

      <div className="shrink-0 px-6 pt-6 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3 pt-1">
            <TaskStatusCheckbox
              status={draftStatus}
              taskTitle={draftTitle || "할 일"}
              onStatusChange={setDraftStatus}
            />
            <Input
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              placeholder="할 일 제목"
              aria-label="할 일 제목"
              autoFocus={task.title === ""}
              className="h-auto min-w-0 flex-1 border-0 bg-transparent px-0 py-0.5 text-2xl leading-tight font-semibold tracking-tight text-foreground shadow-none focus-visible:ring-0 md:text-[28px] dark:bg-transparent"
            />
          </div>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  size="icon-lg"
                  className="shrink-0 rounded-full"
                  aria-label="저장하고 닫기"
                  onClick={handleSave}
                />
              }
            >
              <CheckIcon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="left">
              저장하고 닫기 (Ctrl+Enter)
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 pl-7">
          <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                />
              }
            >
              <CalendarIcon aria-hidden="true" />
              <span className="tabular-nums">
                {formatTaskDate(draftDate)}
              </span>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0">
              <div className="grid grid-cols-2 gap-1 p-2 pb-0">
                {getQuickDates().map((quick) => (
                  <Button
                    key={quick.label}
                    type="button"
                    size="sm"
                    variant={
                      isSameDay(quick.date, draftDate) ? "secondary" : "ghost"
                    }
                    className="justify-between gap-3"
                    onClick={() => {
                      setDraftDate(quick.date)
                      setDatePopoverOpen(false)
                    }}
                  >
                    {quick.label}
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {format(quick.date, "M/d")}
                    </span>
                  </Button>
                ))}
              </div>
              <Calendar
                mode="single"
                className="mx-auto"
                selected={draftDate}
                defaultMonth={draftDate}
                onSelect={(date) => {
                  if (date) {
                    setDraftDate(startOfDay(date))
                    setDatePopoverOpen(false)
                  }
                }}
                locale={ko}
              />
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  className="rounded-full"
                />
              }
            >
              <FolderIcon aria-hidden="true" />
              <span className="max-w-44 truncate">
                {selectedProject?.name ?? "프로젝트 선택"}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="bottom"
              align="start"
              className="w-auto min-w-52"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>프로젝트</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={draftProjectId ?? NO_PROJECT_VALUE}
                  onValueChange={(value) =>
                    setDraftProjectId(
                      value === NO_PROJECT_VALUE ? null : value
                    )
                  }
                >
                  <DropdownMenuRadioItem value={NO_PROJECT_VALUE}>
                    선택 안 함
                  </DropdownMenuRadioItem>
                  {projects.map((project) => (
                    <DropdownMenuRadioItem
                      key={project.id}
                      value={project.id}
                    >
                      {project.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-hidden [&_[data-slot=scroll-area-scrollbar]]:hidden">
        <div className="flex flex-col gap-5 px-6 pb-6">
          <section aria-label="하위 작업" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-2 text-muted-foreground hover:text-foreground"
                onClick={handleAddRootSubtask}
              >
                <PlusIcon aria-hidden="true" />
                <span>하위 작업 추가</span>
              </Button>

              {subtaskCounts.total > 0 ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    최대 {MAX_SUBTASK_DEPTH}단계
                  </span>
                  <Badge variant="outline">
                    {subtaskCounts.completed}/{subtaskCounts.total}
                  </Badge>
                </div>
              ) : null}
            </div>

            {draftSubtasks.length > 0 ? (
              <div className="flex flex-col gap-0.5">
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
            ) : null}
          </section>
        </div>
      </ScrollArea>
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
        className="flex max-h-[85vh] min-h-[520px] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-lg"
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
