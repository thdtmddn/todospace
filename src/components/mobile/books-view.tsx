"use client"

import { useEffect, useRef, useState } from "react"
import { BookOpenIcon, PlusIcon } from "lucide-react"

import { NewBookDialog, NewBookTabDialog } from "@/components/create-dialogs"
import { ItemRow } from "@/components/mobile/item-row"
import { MobileHeader } from "@/components/mobile/mobile-header"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import type { BookItem, BookSubjectTab } from "@/types/books"

/** 어느 탭에도 속하지 않은 책을 모아 보여주는 탭. DB에는 없다. */
const UNASSIGNED_TAB: BookSubjectTab = {
  id: "__unassigned__",
  name: "미지정",
  sortOrder: Number.MAX_SAFE_INTEGER,
}

export function BooksView({
  initialTabs,
  initialBooks,
}: {
  initialTabs: readonly BookSubjectTab[]
  initialBooks: readonly BookItem[]
}) {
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
  const [bookDialogOpen, setBookDialogOpen] = useState(false)
  const [tabDialogOpen, setTabDialogOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  const isUnassigned = (book: BookItem) =>
    !tabs.some((tab) => tab.id === book.tabId)
  const visibleTabs = initialBooks.some(isUnassigned)
    ? [...tabs, UNASSIGNED_TAB]
    : tabs
  // 선택한 탭이 사라졌으면(미지정 책이 없어진 경우 등) 첫 탭을 보여준다.
  const selectedTabId = visibleTabs.some((tab) => tab.id === activeTabId)
    ? activeTabId
    : (visibleTabs[0]?.id ?? "")

  // 새로 만든 탭처럼 화면 밖에 있는 선택한 탭을 보이게 민다.
  useEffect(() => {
    listRef.current
      ?.querySelector('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [selectedTabId])

  return (
    <>
      <MobileHeader
        title="Books"
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="size-11"
                  aria-label="추가"
                />
              }
            >
              <PlusIcon className="size-5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-40">
              <DropdownMenuItem onClick={() => setBookDialogOpen(true)}>
                새 Book
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTabDialogOpen(true)}>
                새 탭
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      {visibleTabs.length > 0 ? (
        <Tabs
          value={selectedTabId}
          onValueChange={(value) => {
            if (typeof value === "string") {
              setActiveTabId(value)
            }
          }}
          className="min-h-0 flex-1 gap-0"
        >
          <div ref={listRef} className="shrink-0 border-b">
            <TabsList
              variant="line"
              aria-label="과목 선택"
              className="w-full justify-start gap-0 overflow-x-auto px-1.5 py-0 group-data-horizontal/tabs:h-11 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {visibleTabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="h-11 max-w-48 flex-none px-2.5 text-[15px] font-medium"
                >
                  <span className="truncate">{tab.name}</span>
                </TabsTrigger>
              ))}
              <TabsIndicator renderBeforeHydration />
            </TabsList>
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
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                {tabBooks.length > 0 ? (
                  <ul className="flex flex-col">
                    {tabBooks.map((book) => (
                      <li key={book.id}>
                        <ItemRow
                          item={{ kind: "book", id: book.id, name: book.title }}
                          href={`/books/${book.id}`}
                          leading={
                            <BookOpenIcon
                              className="size-5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          }
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-10 text-center text-muted-foreground">
                    아직 책이 없습니다
                  </p>
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">
          아직 책이 없습니다
        </p>
      )}

      <NewBookDialog
        bookTabs={tabs}
        open={bookDialogOpen}
        onOpenChange={setBookDialogOpen}
        defaultTabId={selectedTabId}
      />
      <NewBookTabDialog
        tabs={tabs}
        open={tabDialogOpen}
        onOpenChange={setTabDialogOpen}
        onCreated={(created) => {
          setTabs((current) => [...current, created])
          setActiveTabId(created.id)
        }}
      />
    </>
  )
}
