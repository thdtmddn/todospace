import { notFound } from "next/navigation"

import { Badge } from "@/components/reui/badge"
import { DEFAULT_BOOKS, getBookById, getBookSubjectById } from "@/types/books"

export function generateStaticParams() {
  return DEFAULT_BOOKS.map((book) => ({
    bookId: book.id,
  }))
}

export default async function BookDetailPage({
  params,
}: PageProps<"/books/[bookId]">) {
  const { bookId } = await params
  const book = getBookById(bookId)

  if (!book) {
    notFound()
  }

  const subject = getBookSubjectById(book.subjectId)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background px-14 pt-12 pb-8">
      <div className="flex items-center gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight text-foreground">
          {book.title}
        </h1>
        {subject ? <Badge variant="outline">{subject.name}</Badge> : null}
      </div>
    </div>
  )
}
