"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { BookOpenIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { createBookTab, isMissingBooksSchemaError } from "@/lib/books"
import { createClient } from "@/lib/supabase/client"
import type { BookItem, BookSubjectTab } from "@/types/books"
import { ItemCard } from "@/components/item-card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Tabs,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

/** 어느 탭에도 속하지 않은 책을 모아 보여주는 탭. DB에는 없다. */
const UNASSIGNED_TAB: BookSubjectTab = {
  id: "__unassigned__",
  name: "미지정",
  sortOrder: Number.MAX_SAFE_INTEGER,
}

interface BooksWorkspaceProps {
  initialTabs: readonly BookSubjectTab[]
  initialBooks: readonly BookItem[]
}

export function BooksWorkspace({
  initialTabs,
  initialBooks,
}: BooksWorkspaceProps) {
  const router = useRouter()
  const [tabs, setTabs] = useState<BookSubjectTab[]>(() => [...initialTabs])
  const [syncedTabs, setSyncedTabs] = useState(initialTabs)
  const [activeTabId, setActiveTabId] = useState<string>(
    () => initialTabs[0]?.id ?? ""
  )
  // 서버에서 새 목록이 오면 맞춘다. 선택한 탭은 그대로 둔다.
  if (syncedTabs !== initialTabs) {
    setSyncedTabs(initialTabs)
    setTabs([...initialTabs])
  }
  const [addDialogOpen, setAddDialogOpen] = useState(false)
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
      setTabs((current) => [...current, created])
      setActiveTabId(created.id)
      setNewTabName("")
      setAddDialogOpen(false)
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

  const isUnassigned = (book: BookItem) =>
    !tabs.some((tab) => tab.id === book.tabId)
  const visibleTabs = initialBooks.some(isUnassigned)
    ? [...tabs, UNASSIGNED_TAB]
    : tabs
  // 선택한 탭이 사라졌으면(미지정 책이 없어진 경우 등) 첫 탭을 보여준다.
  const selectedTabId = visibleTabs.some((tab) => tab.id === activeTabId)
    ? activeTabId
    : (visibleTabs[0]?.id ?? "")

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background px-14 pt-12 pb-8">
      <h1 className="shrink-0 text-[32px] leading-tight font-bold tracking-tight text-foreground">
        Books
      </h1>

      <Tabs
        value={selectedTabId}
        onValueChange={(value) => {
          if (typeof value === "string") {
            setActiveTabId(value)
          }
        }}
        className="mt-7 flex min-h-0 w-full flex-1 flex-col gap-6"
      >
        <div className="flex w-full shrink-0 items-start justify-between gap-4">
          <TabsList
            variant="line"
            aria-label="과목 선택"
            className="max-w-full justify-start gap-1 overflow-x-auto p-0 group-data-horizontal/tabs:h-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visibleTabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="h-auto flex-none cursor-pointer px-4 pt-2 pb-3.5 text-sm font-medium"
              >
                {tab.name}
              </TabsTrigger>
            ))}
            <TabsIndicator renderBeforeHydration />
          </TabsList>

          <Button
            type="button"
            variant="outline"
            size="default"
            className="mt-0.5 shrink-0"
            onClick={() => setAddDialogOpen(true)}
          >
            <PlusIcon aria-hidden="true" />
            <span>추가</span>
          </Button>
        </div>

        {visibleTabs.map((tab) => {
          const tabBooks = initialBooks.filter((book) =>
            tab === UNASSIGNED_TAB ? isUnassigned(book) : book.tabId === tab.id
          )

          return (
            <TabsContent
              key={tab.id}
              value={tab.id}
              aria-label={`${tab.name} 책장`}
              className="min-h-0 flex-1 overflow-y-auto"
            >
              {tabBooks.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-3">
                  {tabBooks.map((book) => (
                    <ItemCard
                      key={book.id}
                      href={`/books/${book.id}`}
                      title={book.title}
                      leading={
                        <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                          <BookOpenIcon className="size-4" aria-hidden="true" />
                        </span>
                      }
                    />
                  ))}
                </div>
              ) : null}
            </TabsContent>
          )
        })}
      </Tabs>

      <Dialog
        open={addDialogOpen}
        onOpenChange={(open) => {
          setAddDialogOpen(open)
          if (!open) {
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
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                disabled={isCreatingTab}
              >
                취소
              </Button>
              <Button
                type="submit"
                disabled={!newTabName.trim() || isCreatingTab}
              >
                추가
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
