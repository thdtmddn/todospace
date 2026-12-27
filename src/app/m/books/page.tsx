import { Suspense } from "react"

import { BooksView } from "@/components/mobile/books-view"
import { MobileHeader } from "@/components/mobile/mobile-header"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchBooks, fetchBookTabs } from "@/lib/books"
import { createClient } from "@/lib/supabase/server"

function BooksSkeleton() {
  return (
    <>
      <MobileHeader title="Books" />
      <div className="flex min-h-0 flex-1 flex-col gap-2 px-4 pt-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </>
  )
}

async function BooksSection() {
  const supabase = await createClient()
  const [tabs, books] = await Promise.all([
    fetchBookTabs(supabase),
    fetchBooks(supabase),
  ])

  return <BooksView initialTabs={tabs} initialBooks={books} />
}

export default function MobileBooksPage() {
  return (
    <Suspense fallback={<BooksSkeleton />}>
      <BooksSection />
    </Suspense>
  )
}
