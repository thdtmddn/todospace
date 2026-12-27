"use client"

import { useState } from "react"
import { BookOpenIcon, PlusIcon } from "lucide-react"

import type { BookItem, BookSubjectTab } from "@/types/books"
import { NewBookTabDialog } from "@/components/create-dialogs"
import { ItemCard } from "@/components/item-card"
import { Button } from "@/components/ui/button"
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

      <NewBookTabDialog
        tabs={tabs}
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onCreated={(created) => {
          setTabs((current) => [...current, created])
          setActiveTabId(created.id)
        }}
      />
    </div>
  )
}
