import { Suspense } from "react"

import { BooksWorkspace } from "@/components/books/books-workspace"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchBooks, fetchBookTabs } from "@/lib/books"
import { createClient } from "@/lib/supabase/server"

function BooksSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-7 bg-background px-14 pt-12 pb-8">
      <Skeleton className="h-10 w-32" />
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-14" />
          <Skeleton className="h-8 w-14" />
          <Skeleton className="h-8 w-14" />
          <Skeleton className="h-8 w-14" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  )
}

async function BooksDataSection() {
  const supabase = await createClient()
  const [tabs, books] = await Promise.all([
    fetchBookTabs(supabase),
    fetchBooks(supabase),
  ])
  const syncKey = `${tabs.map((tab) => tab.id).join(",")}|${books
    .map((book) => `${book.id}:${book.tabId ?? ""}`)
    .join(",")}`

  return (
    <BooksWorkspace key={syncKey} initialTabs={tabs} initialBooks={books} />
  )
}

export default function BooksPage() {
  return (
    <Suspense fallback={<BooksSkeleton />}>
      <BooksDataSection />
    </Suspense>
  )
}
