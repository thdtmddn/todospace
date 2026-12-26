import { Suspense } from "react"
import { notFound } from "next/navigation"

import { BookTabSelector } from "@/components/books/book-tab-selector"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchBookById, fetchBookTabs } from "@/lib/books"
import { createClient } from "@/lib/supabase/server"

function BookDetailSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 bg-background px-14 pt-12 pb-8">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-16" />
      </div>
    </div>
  )
}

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
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background px-14 pt-12 pb-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight text-foreground">
          {book.title}
        </h1>
        <BookTabSelector
          key={`${book.id}:${book.tabId ?? ""}`}
          bookId={book.id}
          initialTabId={book.tabId}
          tabs={tabs}
        />
      </div>
    </div>
  )
}

export default function BookDetailPage({
  params,
}: PageProps<"/books/[bookId]">) {
  return (
    <Suspense fallback={<BookDetailSkeleton />}>
      <BookDetailSection params={params} />
    </Suspense>
  )
}
