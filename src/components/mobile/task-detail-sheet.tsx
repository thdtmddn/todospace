"use client"

import {
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react"
import { cn } from "cn"
import {
  CalendarClockIcon,
  CalendarIcon,
  CheckIcon,
  ChevronRightIcon,
  FolderIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import { BottomSheet } from "@/components/mobile/bottom-sheet"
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
  formatShortDueDate,
  formatShortTaskDate,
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

/** 한글 조합 중이 아닌 Enter */
function isPlainEnter(event: KeyboardEvent) {
  return event.key === "Enter" && !event.nativeEvent.isComposing
}

/**
 * 내용만큼 늘어나는 입력칸. field-sizing을 모르는 브라우저가 있어서
 * 같은 글을 담은 보이지 않는 칸으로 높이를 잡는다.
 */
function GrowingTextarea({
  value,
  className,
  wrapperClassName,
  ...props
}: ComponentProps<"textarea"> & {
  value: string
  wrapperClassName?: string
}) {
  const shared =
    "col-start-1 row-start-1 min-w-0 text-base whitespace-pre-wrap wrap-anywhere"

  return (
    <div className={cn("grid grid-cols-1", wrapperClassName)}>
      <span aria-hidden="true" className={cn(shared, "invisible", className)}>
        {`${value} `}
      </span>
      <textarea
        {...props}
        value={value}
        rows={1}
        data-base-ui-swipe-ignore=""
        className={cn(
          shared,
          "resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground",
          className
        )}
      />
    </div>
  )
}

const ICON_BUTTON_CLASS_NAME = "size-10 shrink-0 text-muted-foreground"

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

function SubtaskRow(props: SubtaskRowProps) {
  const { item, depth, parentId } = props
  const hasChildren = item.children.length > 0
  const isExpanded = props.expandedIds[item.id] ?? true
  const canAddChild = depth < MAX_SUBTASK_DEPTH

  return (
    <Collapsible
      open={isExpanded}
      onOpenChange={(open) => props.onToggleExpand(item.id, open)}
    >
      <div className="flex min-h-11 items-center gap-2 border-b border-border/60">
        <TaskStatusCheckbox
          status={item.status}
          taskTitle={item.title || `${depth}단계 하위 작업`}
          touch
          onStatusChange={(status) => props.onStatusChange(item.id, status)}
        />
        <input
          value={item.title}
          onChange={(event) => props.onTitleChange(item.id, event.target.value)}
          onKeyDown={(event) => {
            if (!isPlainEnter(event)) return
            event.preventDefault()
            props.onAddSiblingSubtask(parentId)
          }}
          autoFocus={item.id === props.autoFocusId}
          enterKeyHint="next"
          placeholder={`${depth}단계 하위 작업`}
          aria-label={`${depth}단계 하위 작업 제목`}
          data-base-ui-swipe-ignore=""
          className={cn(
            "h-10 min-w-0 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground",
            item.status === "done" && "text-muted-foreground line-through"
          )}
        />
        <div className="flex shrink-0 items-center">
          {hasChildren ? (
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  // ghost는 펼친 상태에 배경을 칠한다. +, × 버튼과 같게 둔다.
                  className={cn(
                    ICON_BUTTON_CLASS_NAME,
                    "aria-expanded:bg-transparent aria-expanded:text-muted-foreground"
                  )}
                  aria-label={
                    isExpanded ? "하위 작업 접기" : "하위 작업 펼치기"
                  }
                />
              }
            >
              <ChevronRightIcon
                aria-hidden="true"
                className={cn(
                  "transition-transform duration-150 motion-reduce:transition-none",
                  isExpanded && "rotate-90"
                )}
              />
            </CollapsibleTrigger>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            className={ICON_BUTTON_CLASS_NAME}
            disabled={!canAddChild}
            aria-label={
              canAddChild
                ? `${depth + 1}단계 하위 작업 추가`
                : `최대 ${MAX_SUBTASK_DEPTH}단계 도달`
            }
            onClick={() => props.onAddChildSubtask(item.id)}
          >
            <PlusIcon aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={ICON_BUTTON_CLASS_NAME}
            aria-label="하위 작업 삭제"
            onClick={() => props.onRemoveSubtask(item.id)}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </div>

      {hasChildren ? (
        <CollapsibleContent>
          {/* 깊어지면 들여쓰기를 줄여 입력칸의 폭을 남긴다. */}
          <div
            className={cn(
              "flex flex-col border-l border-border",
              depth === 1 ? "ml-[9px] pl-1.5" : "ml-0.5 pl-[5px]"
            )}
          >
            {item.children.map((child) => (
              <SubtaskRow
                {...props}
                key={child.id}
                item={child}
                depth={depth + 1}
                parentId={item.id}
              />
            ))}
          </div>
        </CollapsibleContent>
      ) : null}
    </Collapsible>
  )
}

type Panel = "project" | "date" | "due" | "priority"

const PANEL_ID = "task-detail-panel"

/** 제목 아래 한 줄에 놓이는 속성 버튼. 누르면 바로 아래에 선택지가 열린다. */
function Chip({
  label,
  icon,
  value,
  overdue = false,
  open,
  onClick,
}: {
  label: string
  icon: ReactNode
  /** 값이 없으면 이름을 옅게 보인다. */
  value: ReactNode
  overdue?: boolean
  open: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? PANEL_ID : undefined}
      onClick={onClick}
      className={cn(
        "relative flex h-9 shrink-0 items-center gap-1 rounded-full border border-border px-2.5 text-[13px] font-medium whitespace-nowrap outline-none transition-colors after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3.5 [&_svg]:shrink-0",
        !value && "text-muted-foreground",
        overdue && "text-destructive",
        open && "border-ring bg-muted"
      )}
    >
      {icon}
      {value ? (
        <>
          <span className="sr-only">{label}: </span>
          <span className="max-w-40 truncate">{value}</span>
        </>
      ) : (
        label
      )}
    </button>
  )
}

/** 고를 수 있는 값 하나 */
function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      role="radio"
      aria-checked={selected}
      variant={selected ? "secondary" : "ghost"}
      className="h-11 w-full justify-between px-3 text-[15px]"
      onClick={onClick}
    >
      <span className="flex min-w-0 items-center gap-2">{children}</span>
      {selected ? <CheckIcon aria-hidden="true" /> : null}
    </Button>
  )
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
}: {
  task: CalendarEvent<CalendarTaskData>
  projects: ProjectItem[]
  onSave: (payload: TaskDetailSavePayload) => void
  onClose: () => void
  /** 밀어 닫기, 바깥 누르기, Esc가 저장을 거쳐 닫히게 한다. */
  ref: Ref<TaskDetailFormHandle>
}) {
  const form = useTaskDetailForm({ task, projects, onSave, onClose })
  const { close, submitNewSubtask } = form
  const [openPanel, setOpenPanel] = useState<Panel | null>(null)
  const togglePanel = (panel: Panel) =>
    setOpenPanel((current) => (current === panel ? null : panel))

  useImperativeHandle(ref, () => ({ close }), [close])

  return (
    <>
      <div className="sticky top-0 z-10 flex items-start gap-3 bg-popover px-4 pt-1 pb-2">
        <span className="flex h-11 shrink-0 items-center">
          <TaskStatusCheckbox
            status={form.status}
            taskTitle={form.title || "할 일"}
            large
            touch
            onStatusChange={(status) => form.changeStatus(task.id, status)}
          />
        </span>
        <GrowingTextarea
          value={form.title}
          onChange={(event) =>
            form.setTitle(event.target.value.replace(/\n/g, " "))
          }
          onKeyDown={(event) => {
            if (!isPlainEnter(event)) return
            event.preventDefault()
            event.currentTarget.blur()
          }}
          placeholder="무엇을 할까요?"
          aria-label="할 일 제목"
          enterKeyHint="done"
          autoFocus={task.title === ""}
          wrapperClassName="min-w-0 flex-1 max-h-28 overflow-y-auto self-center"
          className={cn(
            "py-1 text-xl leading-7 font-semibold",
            form.isDone && "text-muted-foreground line-through"
          )}
        />
        <Button
          type="button"
          size="icon-lg"
          className="size-11 rounded-full"
          aria-label={form.saveLabel}
          onClick={close}
        >
          <CheckIcon aria-hidden="true" className="size-5" />
        </Button>
      </div>

      <div
        data-base-ui-swipe-ignore="x"
        className="flex gap-1.5 overflow-x-auto overscroll-x-contain px-4 py-1.5 [scrollbar-width:none]"
      >
        <Chip
          label="프로젝트"
          icon={<FolderIcon aria-hidden="true" />}
          value={
            form.selectedProject ? (
              <span className="block max-w-28 truncate">
                {form.selectedProject.name}
              </span>
            ) : null
          }
          open={openPanel === "project"}
          onClick={() => togglePanel("project")}
        />
        <Chip
          label="날짜"
          icon={<CalendarIcon aria-hidden="true" />}
          value={form.date ? formatShortTaskDate(form.date) : null}
          overdue={form.dateOverdue}
          open={openPanel === "date"}
          onClick={() => togglePanel("date")}
        />
        <Chip
          label="마감일"
          icon={<CalendarClockIcon aria-hidden="true" />}
          value={form.dueDate ? formatShortDueDate(form.dueDate) : null}
          overdue={form.dueOverdue}
          open={openPanel === "due"}
          onClick={() => togglePanel("due")}
        />
        <Chip
          label="우선순위"
          icon={<PriorityFlag priority={form.priority} />}
          value={
            form.priority === "none" ? null : TASK_PRIORITY_LABEL[form.priority]
          }
          open={openPanel === "priority"}
          onClick={() => togglePanel("priority")}
        />
      </div>

      {openPanel ? (
        <div
          id={PANEL_ID}
          className="mx-4 mt-1 flex flex-col gap-2.5 rounded-xl border border-border p-2 [&_[data-slot=calendar]]:[--cell-size:--spacing(10)]"
        >
          {openPanel === "project" ? (
            <div
              role="radiogroup"
              aria-label="프로젝트"
              className="flex flex-col gap-0.5"
            >
              {[{ id: null, name: "없음" }, ...projects].map((project) => (
                <Choice
                  key={project.id ?? "none"}
                  selected={(form.selectedProject?.id ?? null) === project.id}
                  onClick={() => {
                    form.setProjectId(project.id)
                    setOpenPanel(null)
                  }}
                >
                  <span className="truncate">{project.name}</span>
                </Choice>
              ))}
            </div>
          ) : null}
          {openPanel === "priority" ? (
            <div
              role="radiogroup"
              aria-label="우선순위"
              className="flex flex-col gap-0.5"
            >
              {TASK_PRIORITY_OPTIONS.map((option) => (
                <Choice
                  key={option.value}
                  selected={form.priority === option.value}
                  onClick={() => {
                    form.setPriority(option.value)
                    setOpenPanel(null)
                  }}
                >
                  <PriorityFlag priority={option.value} />
                  {option.label}
                </Choice>
              ))}
            </div>
          ) : null}
          {openPanel === "date" ? (
            <div className="flex flex-col gap-2.5 [&>button]:h-11">
              <DatePickerPanel
                key="date"
                value={form.date}
                onChange={form.setDate}
                clearLabel="날짜 없음"
              />
            </div>
          ) : null}
          {openPanel === "due" ? (
            <div className="flex flex-col gap-2.5 [&>button]:h-11">
              <DatePickerPanel
                key="due"
                value={form.dueDate}
                onChange={form.setDueDate}
                clearLabel="마감일 없음"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <section aria-label="하위 작업" className="flex flex-col px-4 pt-3">
        <div className="flex justify-between text-[13px] font-medium text-muted-foreground">
          <span>하위 작업</span>
          {form.subtaskCounts.total > 0 ? (
            <span className="tabular-nums">
              {form.subtaskCounts.completed} / {form.subtaskCounts.total}
            </span>
          ) : null}
        </div>
        {form.subtasks.map((item) => (
          <SubtaskRow
            key={item.id}
            item={item}
            depth={1}
            parentId={null}
            autoFocusId={form.autoFocusId}
            expandedIds={form.expandedIds}
            onToggleExpand={form.toggleExpand}
            onTitleChange={form.changeSubtaskTitle}
            onStatusChange={form.changeStatus}
            onAddChildSubtask={form.addChildSubtask}
            onAddSiblingSubtask={form.addSiblingSubtask}
            onRemoveSubtask={form.removeSubtask}
          />
        ))}
        <div className="flex min-h-11 items-center gap-2">
          <PlusIcon
            aria-hidden="true"
            className="size-5 shrink-0 text-muted-foreground"
          />
          <input
            value={form.newSubtaskTitle}
            onChange={(event) => form.setNewSubtaskTitle(event.target.value)}
            onKeyDown={(event) => {
              if (!isPlainEnter(event)) return
              event.preventDefault()
              submitNewSubtask()
            }}
            enterKeyHint="enter"
            placeholder="하위 작업 추가"
            aria-label="하위 작업 추가"
            data-base-ui-swipe-ignore=""
            className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground"
          />
          {form.newSubtaskTitle.trim() ? (
            <Button
              type="button"
              variant="secondary"
              className="h-10 px-4"
              // 입력칸의 포커스를 지켜 키보드가 닫히지 않게 한다.
              onPointerDown={(event) => event.preventDefault()}
              onClick={submitNewSubtask}
            >
              추가
            </Button>
          ) : null}
        </div>
      </section>

      <label className="flex flex-col gap-1.5 px-4 pt-3 pb-4">
        <span className="text-[13px] font-medium text-muted-foreground">
          메모
        </span>
        <GrowingTextarea
          value={form.description}
          onChange={(event) => form.setDescription(event.target.value)}
          placeholder="필요한 내용을 적어 두세요"
          className="min-h-24 rounded-xl border border-input px-3 py-2.5 leading-relaxed focus-visible:border-ring"
        />
      </label>
    </>
  )
}

/** 아래에서 올라오는 상세창. 어떻게 닫든 저장한다. */
export function TaskDetailSheet({
  task,
  projects,
  open,
  onOpenChange,
  onSave,
}: {
  task: CalendarEvent<CalendarTaskData> | null
  projects: ProjectItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (payload: TaskDetailSavePayload) => void
}) {
  const formRef = useRef<TaskDetailFormHandle>(null)
  // 내려가는 동안에도 내용이 남게 마지막 작업을 기억하고,
  // 열 때마다 session을 올려 상세창을 새로 만든다.
  const [last, setLast] = useState({ open, session: 0, task })
  if (open !== last.open || (task && task.id !== last.task?.id)) {
    setLast({
      open,
      session: open && !last.open ? last.session + 1 : last.session,
      task: task ?? last.task,
    })
  }
  const shown = task ?? last.task

  return (
    <BottomSheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && formRef.current) {
          formRef.current.close()
          return
        }
        onOpenChange(nextOpen)
      }}
      title={shown?.title || "할 일 상세 설정"}
      hideTitle
      description="할 일 제목, 상태, 날짜, 프로젝트, 최대 5단계 하위 작업 및 메모를 설정합니다."
    >
      {shown ? (
        <TaskDetailForm
          key={`${shown.id}:${last.session}`}
          ref={formRef}
          task={shown}
          projects={projects}
          onSave={onSave}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </BottomSheet>
  )
}
