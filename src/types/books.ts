export interface BookSubjectTab {
  id: string
  name: string
}

export const DEFAULT_BOOK_SUBJECTS: readonly BookSubjectTab[] = [
  { id: "korean", name: "국어" },
  { id: "english", name: "영어" },
  { id: "math", name: "수학" },
  { id: "social", name: "사회" },
  { id: "science", name: "과학" },
  { id: "korean-history", name: "한국사" },
]
