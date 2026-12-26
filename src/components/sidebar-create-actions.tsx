"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { ChevronsUpDownIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { createBook, isMissingBooksSchemaError } from "@/lib/books"
import { createProject } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"
import type { BookSubjectTab } from "@/types/books"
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
import { SidebarGroupAction } from "@/components/ui/sidebar"

const NO_BOOK_TAB_VALUE = "__none__"

/** Books 제목에 마우스를 올리면 나타나는 새 Book 버튼과 팝업. */
export function NewBookAction({
  bookTabs: initialBookTabs,
}: {
  bookTabs: readonly BookSubjectTab[]
}) {
  const [newBookOpen, setNewBookOpen] = useState(false)
  const [newBookTitle, setNewBookTitle] = useState("")
  const [newBookTabId, setNewBookTabId] = useState<string>(
    initialBookTabs[0]?.id ?? NO_BOOK_TAB_VALUE
  )
  const [isCreatingBook, setIsCreatingBook] = useState(false)
  const router = useRouter()

  const selectedBookTab = initialBookTabs.find(
    (tab) => tab.id === newBookTabId
  )

  const handleOpenNewBook = () => {
    setNewBookTabId(initialBookTabs[0]?.id ?? NO_BOOK_TAB_VALUE)
    setNewBookOpen(true)
  }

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
      setNewBookOpen(false)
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
    <>
      <SidebarGroupAction
        type="button"
        aria-label="새 Book"
        title="새 Book"
        onClick={handleOpenNewBook}
        className="top-1.5 right-1 cursor-pointer opacity-0 transition-opacity group-hover/header:opacity-100 focus-visible:opacity-100"
      >
        <PlusIcon aria-hidden="true" />
      </SidebarGroupAction>

      <Dialog
        open={newBookOpen}
        onOpenChange={(open) => {
          setNewBookOpen(open)
          if (!open) {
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
                      className="w-full justify-between"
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
                      {initialBookTabs.map((tab) => (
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
                onClick={() => setNewBookOpen(false)}
                disabled={isCreatingBook}
              >
                취소
              </Button>
              <Button
                type="submit"
                disabled={!newBookTitle.trim() || isCreatingBook}
              >
                생성
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Projects 제목에 마우스를 올리면 나타나는 새 Project 버튼과 팝업. */
export function NewProjectAction() {
  const [newProjectOpen, setNewProjectOpen] = useState(false)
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
      setNewProjectOpen(false)
      router.refresh()
    } catch {
      toast.error("프로젝트 생성에 실패했습니다")
    } finally {
      setIsCreatingProject(false)
    }
  }

  return (
    <>
      <SidebarGroupAction
        type="button"
        aria-label="새 Project"
        title="새 Project"
        onClick={() => setNewProjectOpen(true)}
        className="top-1.5 right-1 cursor-pointer opacity-0 transition-opacity group-hover/header:opacity-100 focus-visible:opacity-100"
      >
        <PlusIcon aria-hidden="true" />
      </SidebarGroupAction>

      <Dialog
        open={newProjectOpen}
        onOpenChange={(open) => {
          setNewProjectOpen(open)
          if (!open) {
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
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewProjectOpen(false)}
                disabled={isCreatingProject}
              >
                취소
              </Button>
              <Button
                type="submit"
                disabled={!newProjectName.trim() || isCreatingProject}
              >
                생성
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
