"use client"

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react"
import { cn } from "cn"
import { toast } from "sonner"
import {
  ArrowUpIcon,
  ChevronDownIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ImageIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { useQuickAdd } from "@/hooks/use-quick-add"

interface PromptAttachment {
  id: string
  name: string
  size: number
  type: string
}

const TASK_MODES = [
  { id: "auto", label: "작업 자동 정리" },
  { id: "breakdown", label: "프로젝트 세분화" },
  { id: "note", label: "빠른 메모" },
] as const

function renderFileIcon(type: string, name: string) {
  const lower = name.toLowerCase()
  if (type.startsWith("image/")) {
    return <ImageIcon aria-hidden="true" />
  }
  if (
    lower.endsWith(".csv") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".xlsx")
  ) {
    return <FileSpreadsheetIcon aria-hidden="true" />
  }
  return <FileTextIcon aria-hidden="true" />
}

/**
 * 홈의 큰 입력창. 지금은 한 줄을 작업 하나로 저장한다.
 * 입력 모드와 첨부는 일정 관리 에이전트를 붙일 자리이고, 아직 저장에 쓰이지 않는다.
 */
export function PromptInput({
  compact = false,
  submitOnEnter = true,
  placeholder = "할 일이나 프로젝트를 자유롭게 입력하세요... (Enter로 전송, Shift+Enter로 줄바꿈)",
  onFocus,
  onSubmitted,
}: {
  /** 한 줄 모양. 도구 줄만 감추고 입력칸은 그대로 두어 포커스가 남는다. */
  compact?: boolean
  /** false면 Enter는 줄바꿈 */
  submitOnEnter?: boolean
  placeholder?: string
  onFocus?: () => void
  onSubmitted?: () => void
} = {}) {
  const textareaId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { text, setText, pending, submit, handleKeyDown } = useQuickAdd(null, {
    submitOnEnter,
  })
  const [mode, setMode] = useState<string>(TASK_MODES[0].id)
  const [attachments, setAttachments] = useState<PromptAttachment[]>([])

  const selectedMode =
    TASK_MODES.find((item) => item.id === mode) ?? TASK_MODES[0]
  const canSend = text.trim().length > 0 && !pending

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files
    if (!fileList || fileList.length === 0) return

    const nextItems: PromptAttachment[] = Array.from(fileList).map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type,
    }))

    setAttachments((current) => [...current, ...nextItems])
    event.target.value = ""
  }

  const handleRemoveAttachment = (id: string) => {
    setAttachments((current) => current.filter((item) => item.id !== id))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSend || !(await submit())) return

    if (attachments.length > 0) {
      setAttachments([])
      toast.info("첨부 파일은 아직 저장되지 않습니다", {
        description: "적은 할 일만 추가했습니다.",
      })
    }
    onSubmitted?.()
  }

  return (
    <div className="w-full text-left">
      <form onSubmit={handleSubmit} className="w-full">
        <Field>
          <FieldLabel htmlFor={textareaId} className="sr-only">
            할 일 또는 프로젝트 입력
          </FieldLabel>
          <InputGroup className="rounded-2xl">
            {attachments.length > 0 ? (
              <InputGroupAddon
                align="block-start"
                className={cn("px-3 pt-3", compact && "hidden")}
              >
                <AttachmentGroup role="group" aria-label="첨부된 파일">
                  {attachments.map((file) => (
                    <Attachment key={file.id} size="xs" className="max-w-52">
                      <AttachmentMedia>
                        {renderFileIcon(file.type, file.name)}
                      </AttachmentMedia>
                      <AttachmentContent>
                        <AttachmentTitle>{file.name}</AttachmentTitle>
                      </AttachmentContent>
                      <AttachmentActions>
                        <AttachmentAction
                          type="button"
                          className="mobile:relative mobile:after:absolute mobile:after:-inset-3"
                          aria-label={`${file.name} 제거`}
                          onClick={() => handleRemoveAttachment(file.id)}
                        >
                          <XIcon aria-hidden="true" />
                        </AttachmentAction>
                      </AttachmentActions>
                    </Attachment>
                  ))}
                </AttachmentGroup>
              </InputGroupAddon>
            ) : null}

            <InputGroupTextarea
              id={textareaId}
              value={text}
              readOnly={pending}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={onFocus}
              placeholder={placeholder}
              rows={compact ? 1 : undefined}
              className={cn(
                "mobile:text-base",
                compact
                  ? "field-sizing-fixed h-11 min-h-11 overflow-hidden px-4 py-2.5"
                  : "field-sizing-content max-h-40 min-h-16 px-4 pt-4 pb-2"
              )}
            />

            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileChange}
              aria-hidden="true"
              tabIndex={-1}
            />

            <InputGroupAddon
              align="block-end"
              className={cn("px-3 pb-3", compact && "hidden")}
            >
              <InputGroupButton
                type="button"
                size="icon-sm"
                variant="outline"
                className="rounded-full mobile:size-11"
                aria-label="파일 첨부"
                onClick={() => fileInputRef.current?.click()}
              >
                <PlusIcon aria-hidden="true" />
              </InputGroupButton>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <InputGroupButton
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="mobile:h-11"
                    />
                  }
                >
                  <span>{selectedMode.label}</span>
                  <ChevronDownIcon aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align="start"
                  className="w-auto min-w-44"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>입력 모드</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={mode}
                      onValueChange={setMode}
                    >
                      {TASK_MODES.map((item) => (
                        <DropdownMenuRadioItem key={item.id} value={item.id}>
                          {item.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <InputGroupButton
                type="submit"
                size="icon-sm"
                variant={canSend ? "default" : "secondary"}
                className="ml-auto rounded-full mobile:size-11"
                // disabled를 쓰면 InputGroup 전체가 흐려진다.
                aria-disabled={!canSend}
                aria-label="프롬프트 전송"
              >
                <ArrowUpIcon aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
      </form>
      <span className="sr-only" aria-live="polite">
        {attachments.length > 0 ? `파일 ${attachments.length}개 첨부됨` : ""}
      </span>
    </div>
  )
}
