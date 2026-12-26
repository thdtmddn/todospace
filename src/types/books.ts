export interface BookSubjectTab {
  id: string
  name: string
  sortOrder: number
}

export interface BookItem {
  id: string
  title: string
  description: string
  tabId: string | null
  tabName?: string
  sortOrder: number
}

export const DEFAULT_BOOK_SUBJECTS: readonly BookSubjectTab[] = [
  { id: "korean", name: "국어", sortOrder: 0 },
  { id: "english", name: "영어", sortOrder: 1 },
  { id: "math", name: "수학", sortOrder: 2 },
  { id: "social", name: "사회", sortOrder: 3 },
  { id: "science", name: "과학", sortOrder: 4 },
  { id: "korean-history", name: "한국사", sortOrder: 5 },
]

export const DEFAULT_BOOKS: readonly BookItem[] = [
  {
    id: "integrated-science-2",
    title: "개념완성 통합과학2",
    description: "",
    tabId: "science",
    tabName: "과학",
    sortOrder: 0,
  },
]
