import { BooksWorkspace } from "@/components/books/books-workspace"
import { DEFAULT_BOOK_SUBJECTS } from "@/types/books"

export default function BooksPage() {
  return <BooksWorkspace initialSubjects={DEFAULT_BOOK_SUBJECTS} />
}
