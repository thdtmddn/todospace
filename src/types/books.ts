export interface BookSubjectTab {
  id: string
  name: string
}

export interface BookItem {
  id: string
  title: string
  subjectId: string
}

export const DEFAULT_BOOK_SUBJECTS: readonly BookSubjectTab[] = [
  { id: "korean", name: "국어" },
  { id: "english", name: "영어" },
  { id: "math", name: "수학" },
  { id: "social", name: "사회" },
  { id: "science", name: "과학" },
  { id: "korean-history", name: "한국사" },
]

export const DEFAULT_BOOKS: readonly BookItem[] = [
  {
    id: "integrated-science-2",
    title: "개념완성 통합과학2",
    subjectId: "science",
  },
]

export function getBookById(bookId: string): BookItem | undefined {
  return DEFAULT_BOOKS.find((book) => book.id === bookId)
}

export function getBookSubjectById(
  subjectId: string
): BookSubjectTab | undefined {
  return DEFAULT_BOOK_SUBJECTS.find((subject) => subject.id === subjectId)
}
