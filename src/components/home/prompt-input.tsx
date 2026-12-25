"use client"

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react"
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

export function PromptInput() {
  const textareaId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [text, setText] = useState("")
  const [mode, setMode] = useState<string>(TASK_MODES[0].id)
  const [attachments, setAttachments] = useState<PromptAttachment[]>([])

  const selectedMode =
    TASK_MODES.find((item) => item.id === mode) ?? TASK_MODES[0]
  const canSend = text.trim().length > 0 || attachments.length > 0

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

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      if (canSend) {
        formRef.current?.requestSubmit()
      }
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSend) return

    const trimmed = text.trim()
    const summaryParts: string[] = [selectedMode.label]
    if (trimmed) {
      summaryParts.push(
        trimmed.length > 36 ? `${trimmed.slice(0, 36)}…` : trimmed
      )
    }
    if (attachments.length > 0) {
      summaryParts.push(`첨부 ${attachments.length}개`)
    }

    toast.success("작업을 접수했습니다", {
      description: summaryParts.join(" · "),
    })

    setText("")
    setAttachments([])
  }

  return (
    <div className="w-full text-left">
      <form ref={formRef} onSubmit={handleSubmit} className="w-full">
        <Field>
          <FieldLabel htmlFor={textareaId} className="sr-only">
            할 일 또는 프로젝트 입력
          </FieldLabel>
          <InputGroup className="rounded-2xl">
            {attachments.length > 0 ? (
              <InputGroupAddon align="block-start" className="px-3 pt-3">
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
              onChange={(event) => setText(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="할 일이나 프로젝트를 자유롭게 입력하세요... (Enter로 전송, Shift+Enter로 줄바꿈)"
              className="field-sizing-content max-h-40 min-h-16 px-4 pt-4 pb-2"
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

            <InputGroupAddon align="block-end" className="px-3 pb-3">
              <InputGroupButton
                type="button"
                size="icon-sm"
                variant="outline"
                className="rounded-full"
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
                variant="default"
                className="ml-auto rounded-full"
                disabled={!canSend}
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
