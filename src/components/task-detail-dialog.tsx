"use client"

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react"
import { differenceInCalendarDays } from "date-fns"
import { cn } from "cn"
import {
  CalendarClockIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import { PriorityFlag } from "@/components/priority-flag"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { TaskStatusCheckbox } from "@/components/task-status-checkbox"
import { DatePickerPanel } from "@/components/tasks/date-picker-panel"
import { Button } from "@/components/ui/button"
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
import {
  formatRelativeDay,
  formatTaskDate,
  useTaskDetailForm,
  type TaskDetailSavePayload,
} from "@/hooks/use-task-detail-form"
import {
  MAX_SUBTASK_DEPTH,
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_OPTIONS,
  type CalendarTaskData,
  type SubtaskItem,
  type TaskStatus,
} from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

export type { TaskDetailSavePayload }

/** 오른쪽 열에 보이는 날짜 값 */
function DateValue({ date, overdue }: { date: Date; overdue: boolean }) {
  return (
    <>
      {formatTaskDate(date)}
      <span
        className={cn(
          "ml-2 text-[13px] font-normal",
          overdue ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {formatRelativeDay(differenceInCalendarDays(date, new Date()))}
      </span>
    </>
  )
}

interface SubtaskRowProps {
  item: SubtaskItem
  depth: number
  parentId: string | null
  autoFocusId: string | null
  expandedIds: Record<string, boolean>
  onToggleExpand: (id: string, open: boolean) => void
  onTitleChange: (id: string, title: string) => void
  onStatusChange: (id: string, status: TaskStatus) => void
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
  onTitleChange,
  onStatusChange,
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
          onStatusChange={(nextStatus) => onStatusChange(item.id, nextStatus)}
        />

        <Input
          value={item.title}
          onChange={(event) => onTitleChange(item.id, event.target.value)}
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
                onTitleChange={onTitleChange}
                onStatusChange={onStatusChange}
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
  /** 창 바깥 클릭과 Esc가 저장을 거쳐 닫히게 한다. */
  ref: Ref<TaskDetailFormHandle>
}

interface TaskDetailFormHandle {
  close: () => void
}

function TaskDetailForm({
  task,
  projects,
  onSave,
  onClose,
  ref,
}: TaskDetailFormProps) {
  const {
    saveLabel,
    isDone,
    status: draftStatus,
    title: draftTitle,
    setTitle: setDraftTitle,
    description: draftDescription,
    setDescription: setDraftDescription,
    date: draftDate,
    setDate: setDraftDate,
    dueDate,
    setDueDate,
    dateOverdue,
    dueOverdue,
    setProjectId: setDraftProjectId,
    selectedProject,
    priority: draftPriority,
    setPriority: setDraftPriority,
    subtasks: draftSubtasks,
    subtaskCounts,
    autoFocusId,
    expandedIds,
    toggleExpand: handleToggleExpand,
    changeStatus: handleStatusChange,
    changeSubtaskTitle: handleSubtaskTitleChange,
    addChildSubtask: handleAddChildSubtask,
    addSiblingSubtask: handleAddSiblingSubtask,
    removeSubtask: handleRemoveSubtask,
    newSubtaskTitle,
    setNewSubtaskTitle,
    submitNewSubtask: handleSubmitNewSubtask,
    close: handleClose,
  } = useTaskDetailForm({ task, projects, onSave, onClose })
  const [openPanel, setOpenPanel] = useState<
    "project" | "date" | "due" | "priority" | null
  >(null)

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

  useImperativeHandle(ref, () => ({ close: handleClose }), [handleClose])

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.isComposing) return

      // Esc는 Dialog가 처리한다(열린 팝업이 있으면 팝업만 닫힌다).
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        handleClose()
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown, true)
    return () =>
      window.removeEventListener("keydown", handleGlobalKeyDown, true)
  }, [handleClose])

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
            onStatusChange={(status) => handleStatusChange(task.id, status)}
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
                  size="icon-lg"
                  className="size-11 rounded-full"
                  aria-label={saveLabel}
                  onClick={handleClose}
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

      {/* 두 칸은 따로 스크롤한다. 좁아서 위아래로 쌓이면 함께 스크롤한다. */}
      <div className="flex h-[620px] min-h-0 flex-col overflow-y-auto [scrollbar-width:none] md:flex-row md:overflow-hidden">
        <div className="flex min-w-0 shrink-0 flex-col gap-6 px-7 py-6 [scrollbar-width:none] md:flex-[999_1_400px] md:overflow-y-auto">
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
                  onTitleChange={handleSubtaskTitleChange}
                  onStatusChange={handleStatusChange}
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

        <div className="min-w-0 shrink-0 grow bg-background/60 px-4 pt-3 pb-4 [scrollbar-width:none] md:flex-[1_1_312px] md:overflow-y-auto">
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
                  dateOverdue
                    ? "text-destructive"
                    : "text-muted-foreground"
                )}
              />
            }
            value={
              draftDate ? (
                <DateValue date={draftDate} overdue={dateOverdue} />
              ) : null
            }
            open={openPanel === "date"}
            onOpenChange={(open) => setOpenPanel(open ? "date" : null)}
          >
            <DatePickerPanel
              value={draftDate}
              onChange={setDraftDate}
              clearLabel="날짜 없음"
            />
          </PropertySection>

          <PropertySection
            label="마감일"
            icon={
              <CalendarClockIcon
                aria-hidden="true"
                className={cn(
                  "size-4.5 shrink-0",
                  dueOverdue
                    ? "text-destructive"
                    : "text-muted-foreground"
                )}
              />
            }
            value={
              dueDate ? (
                <DateValue date={dueDate} overdue={dueOverdue} />
              ) : null
            }
            open={openPanel === "due"}
            onOpenChange={(open) => setOpenPanel(open ? "due" : null)}
          >
            <DatePickerPanel
              value={dueDate}
              onChange={setDueDate}
              clearLabel="마감일 없음"
            />
          </PropertySection>

          <PropertySection
            label="우선순위"
            icon={
              <PriorityFlag
                priority={draftPriority}
                className="size-4.5 shrink-0"
              />
            }
            value={
              draftPriority === "none"
                ? null
                : TASK_PRIORITY_LABEL[draftPriority]
            }
            open={openPanel === "priority"}
            onOpenChange={(open) => setOpenPanel(open ? "priority" : null)}
          >
            <div
              role="radiogroup"
              aria-label="우선순위"
              className="flex flex-col gap-0.5"
            >
              {TASK_PRIORITY_OPTIONS.map((option) => {
                const selected = draftPriority === option.value
                return (
                  <Button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    variant={selected ? "secondary" : "ghost"}
                    size="lg"
                    className="justify-between"
                    onClick={() => {
                      setDraftPriority(option.value)
                      setOpenPanel(null)
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <PriorityFlag priority={option.value} />
                      {option.label}
                    </span>
                    {selected ? <CheckIcon aria-hidden="true" /> : null}
                  </Button>
                )
              })}
            </div>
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
  const formRef = useRef<TaskDetailFormHandle>(null)

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && formRef.current) {
          formRef.current.close()
          return
        }
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
        className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden rounded-[34px] p-0 sm:max-w-[872px]"
      >
        {task ? (
          <TaskDetailForm
            key={task.id}
            ref={formRef}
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
