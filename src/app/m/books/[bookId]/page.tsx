import { Suspense } from "react"
import { notFound } from "next/navigation"

import { BookTabSelector } from "@/components/books/book-tab-selector"
import { ItemMenuButton } from "@/components/mobile/item-menu-button"
import { MobileHeader } from "@/components/mobile/mobile-header"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchBookById, fetchBookTabs } from "@/lib/books"
import { createClient } from "@/lib/supabase/server"

async function BookDetailSection({
  params,
}: {
  params: Promise<{ bookId: string }>
}) {
  const { bookId } = await params
  const supabase = await createClient()
  const [book, tabs] = await Promise.all([
    fetchBookById(supabase, bookId),
    fetchBookTabs(supabase),
  ])

  if (!book) {
    notFound()
  }

  return (
    <>
      <MobileHeader
        // 긴 제목도 읽을 수 있게 두 줄까지 보인다.
        title={
          <span className="line-clamp-2 text-base leading-tight wrap-anywhere whitespace-normal">
            {book.title}
          </span>
        }
        backHref="/books"
        actions={
          <ItemMenuButton
            item={{ kind: "book", id: book.id, name: book.title }}
          />
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4">
          <span className="text-[15px] text-muted-foreground">소속 탭</span>
          {/* 공용 선택기의 작은 배지를 손가락으로 누를 수 있게 키운다. */}
          <div className="flex min-w-0 [&_[data-slot=badge]]:h-8 [&_[data-slot=badge]]:px-3 [&_[data-slot=badge]]:text-[13px] [&>button]:relative [&>button]:after:absolute [&>button]:after:-inset-x-1 [&>button]:after:-inset-y-1.5">
            <BookTabSelector
              key={`${book.id}:${book.tabId ?? ""}`}
              bookId={book.id}
              initialTabId={book.tabId}
              tabs={tabs}
            />
          </div>
        </div>
      </div>
    </>
  )
}

export default function MobileBookDetailPage({
  params,
}: PageProps<"/m/books/[bookId]">) {
  return (
    <Suspense
      fallback={
        <MobileHeader
          title={<Skeleton className="h-5 w-40" />}
          backHref="/books"
        />
      }
    >
      <BookDetailSection params={params} />
    </Suspense>
  )
}
