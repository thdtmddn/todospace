"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { ChevronsUpDownIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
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
import { Label } from "@/components/ui/label"
import {
  createBook,
  createBookTab,
  isMissingBooksSchemaError,
} from "@/lib/books"
import { createProject } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"
import type { BookSubjectTab } from "@/types/books"

const NO_BOOK_TAB_VALUE = "__none__"

/** 새 Book 팝업. defaultTabId를 생략하면 첫 탭, null이면 '선택 안 함'. */
export function NewBookDialog({
  bookTabs,
  open,
  onOpenChange,
  defaultTabId,
}: {
  bookTabs: readonly BookSubjectTab[]
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultTabId?: string | null
}) {
  const initialTabId = () => {
    if (defaultTabId === undefined) {
      return bookTabs[0]?.id ?? NO_BOOK_TAB_VALUE
    }
    // '미지정'처럼 DB에 없는 탭은 '선택 안 함'으로 둔다.
    return (
      bookTabs.find((tab) => tab.id === defaultTabId)?.id ?? NO_BOOK_TAB_VALUE
    )
  }
  const [newBookTitle, setNewBookTitle] = useState("")
  const [newBookTabId, setNewBookTabId] = useState<string>(initialTabId)
  const [isCreatingBook, setIsCreatingBook] = useState(false)
  const router = useRouter()
  // 열 때마다 소속 탭을 다시 고른다.
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (open) setNewBookTabId(initialTabId())
  }

  const selectedBookTab = bookTabs.find((tab) => tab.id === newBookTabId)

  const handleCreateBook = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = newBookTitle.trim()
    if (!trimmed || isCreatingBook) return

    setIsCreatingBook(true)
    try {
      const targetTabId =
        newBookTabId === NO_BOOK_TAB_VALUE ? null : newBookTabId
      const created = await createBook(createClient(), {
        title: trimmed,
        tabId: targetTabId,
      })
      toast.success("새 Book을 만들었습니다", {
        description: created.tabName
          ? `${created.title} · ${created.tabName}`
          : created.title,
      })
      setNewBookTitle("")
      onOpenChange(false)
      router.refresh()
      router.push(`/books/${created.id}`)
    } catch (error) {
      if (isMissingBooksSchemaError(error)) {
        toast.error("Books DB 테이블이 아직 생성되지 않았습니다", {
          description:
            "supabase/migrations/20261226160000_create_book_tabs_and_books.sql을 실행해 주세요.",
        })
      } else {
        toast.error("Book 생성에 실패했습니다")
      }
    } finally {
      setIsCreatingBook(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) {
          setNewBookTitle("")
        }
      }}
    >
      <DialogContent
        overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
        className="sm:max-w-sm"
      >
        <form onSubmit={handleCreateBook} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>새 Book</DialogTitle>
            <DialogDescription>
              책 제목과 소속될 Books 탭을 선택해 주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-book-title">책 제목</Label>
            <Input
              id="new-book-title"
              value={newBookTitle}
              onChange={(event) => setNewBookTitle(event.target.value)}
              placeholder="예: 개념완성 통합과학2"
              autoFocus
              disabled={isCreatingBook}
              className="mobile:h-11 mobile:text-base"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>소속 탭</Label>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isCreatingBook}
                    className="w-full justify-between mobile:h-11"
                  />
                }
              >
                <span className="truncate">
                  {selectedBookTab?.name ?? "선택 안 함"}
                </span>
                <ChevronsUpDownIcon
                  className="opacity-60"
                  aria-hidden="true"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="bottom"
                align="start"
                className="w-auto min-w-52"
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Books 탭</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={newBookTabId}
                    onValueChange={setNewBookTabId}
                  >
                    <DropdownMenuRadioItem value={NO_BOOK_TAB_VALUE}>
                      선택 안 함
                    </DropdownMenuRadioItem>
                    {bookTabs.map((tab) => (
                      <DropdownMenuRadioItem key={tab.id} value={tab.id}>
                        {tab.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isCreatingBook}
              className="mobile:h-11"
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={!newBookTitle.trim() || isCreatingBook}
              className="mobile:h-11"
            >
              생성
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NewProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [newProjectName, setNewProjectName] = useState("")
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const router = useRouter()

  const handleCreateProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = newProjectName.trim()
    if (!trimmed || isCreatingProject) return

    setIsCreatingProject(true)
    try {
      await createProject(createClient(), { name: trimmed })
      toast.success("새 프로젝트를 만들었습니다", {
        description: trimmed,
      })
      setNewProjectName("")
      onOpenChange(false)
      router.refresh()
    } catch {
      toast.error("프로젝트 생성에 실패했습니다")
    } finally {
      setIsCreatingProject(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) {
          setNewProjectName("")
        }
      }}
    >
      <DialogContent
        overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
        className="sm:max-w-sm"
      >
        <form onSubmit={handleCreateProject} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>새 프로젝트</DialogTitle>
            <DialogDescription>
              할 일을 분류할 프로젝트 이름을 입력해 주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-project-name">프로젝트 이름</Label>
            <Input
              id="new-project-name"
              value={newProjectName}
              onChange={(event) => setNewProjectName(event.target.value)}
              placeholder="예: 중간고사 대비, 웹 디자인"
              autoFocus
              disabled={isCreatingProject}
              className="mobile:h-11 mobile:text-base"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isCreatingProject}
              className="mobile:h-11"
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={!newProjectName.trim() || isCreatingProject}
              className="mobile:h-11"
            >
              생성
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NewBookTabDialog({
  tabs,
  open,
  onOpenChange,
  onCreated,
}: {
  tabs: readonly BookSubjectTab[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (tab: BookSubjectTab) => void
}) {
  const router = useRouter()
  const [newTabName, setNewTabName] = useState("")
  const [isCreatingTab, setIsCreatingTab] = useState(false)

  const handleAddTab = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = newTabName.trim()
    if (!trimmed || isCreatingTab) return

    const exists = tabs.some(
      (tab) => tab.name.toLowerCase() === trimmed.toLowerCase()
    )
    if (exists) {
      toast.error("이미 같은 이름의 탭이 있습니다", {
        description: trimmed,
      })
      return
    }

    setIsCreatingTab(true)
    try {
      const created = await createBookTab(createClient(), {
        name: trimmed,
        sortOrder: tabs.length,
      })
      onCreated(created)
      setNewTabName("")
      onOpenChange(false)
      toast.success("새 탭을 추가했습니다", {
        description: created.name,
      })
      router.refresh()
    } catch (error) {
      if (isMissingBooksSchemaError(error)) {
        toast.error("Books DB 테이블이 아직 생성되지 않았습니다", {
          description:
            "supabase/migrations/20261226160000_create_book_tabs_and_books.sql을 실행해 주세요.",
        })
      } else {
        toast.error("탭 추가에 실패했습니다")
      }
    } finally {
      setIsCreatingTab(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) {
          setNewTabName("")
        }
      }}
    >
      <DialogContent
        overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
        className="sm:max-w-sm"
      >
        <form onSubmit={handleAddTab} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>새 탭 추가</DialogTitle>
            <DialogDescription>
              Books에서 분류할 과목 또는 주제 이름을 입력해 주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-book-subject-name">탭 이름</Label>
            <Input
              id="new-book-subject-name"
              value={newTabName}
              onChange={(event) => setNewTabName(event.target.value)}
              placeholder="예: 세계사, 물리학, 프로그래밍"
              autoFocus
              disabled={isCreatingTab}
              className="mobile:h-11 mobile:text-base"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isCreatingTab}
              className="mobile:h-11"
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={!newTabName.trim() || isCreatingTab}
              className="mobile:h-11"
            >
              추가
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
