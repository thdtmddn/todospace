import type { SupabaseClient } from "@supabase/supabase-js"

import {
  DEFAULT_BOOKS,
  DEFAULT_BOOK_SUBJECTS,
  type BookItem,
  type BookSubjectTab,
} from "@/types/books"
import type { Database, Tables } from "@/types/database"

type DbClient = SupabaseClient<Database>
type BookTabRow = Tables<"book_tabs">

interface BookQueryRow {
  id: string
  title: string
  description: string
  tab_id: string | null
  sort_order: number
  book_tabs:
    | { id: string; name: string }
    | Array<{ id: string; name: string }>
    | null
}

function mapBookTabRow(row: BookTabRow): BookSubjectTab {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
  }
}

function mapBookRow(row: BookQueryRow): BookItem {
  const joinedTab = Array.isArray(row.book_tabs)
    ? row.book_tabs[0]
    : row.book_tabs

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    tabId: row.tab_id,
    tabName: joinedTab?.name,
    sortOrder: row.sort_order,
  }
}

export function isMissingBooksSchemaError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const code = "code" in error ? String(error.code) : ""
  const message = "message" in error ? String(error.message) : ""
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    message.includes("book_tabs") ||
    message.includes("public.books")
  )
}

export async function fetchBookTabs(
  supabase: DbClient
): Promise<BookSubjectTab[]> {
  const { data, error } = await supabase
    .from("book_tabs")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })

  if (error) {
    if (isMissingBooksSchemaError(error)) {
      return [...DEFAULT_BOOK_SUBJECTS]
    }
    throw error
  }

  return (data ?? []).map(mapBookTabRow)
}

export async function createBookTab(
  supabase: DbClient,
  input: { name: string; sortOrder?: number }
): Promise<BookSubjectTab> {
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    throw new Error("탭 이름을 입력해 주세요.")
  }

  let sortOrder = input.sortOrder
  if (sortOrder === undefined) {
    const { data: lastTab } = await supabase
      .from("book_tabs")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle()
    sortOrder = (lastTab?.sort_order ?? -1) + 1
  }

  const { data, error } = await supabase
    .from("book_tabs")
    .insert({
      name: trimmedName,
      sort_order: sortOrder,
    })
    .select("*")
    .single()

  if (error) {
    throw error
  }

  return mapBookTabRow(data)
}

export async function deleteBookTab(
  supabase: DbClient,
  tabId: string
): Promise<void> {
  const { error } = await supabase.from("book_tabs").delete().eq("id", tabId)

  if (error) {
    throw error
  }
}

export async function fetchBooks(supabase: DbClient): Promise<BookItem[]> {
  const { data, error } = await supabase
    .from("books")
    .select("id, title, description, tab_id, sort_order, book_tabs(id, name)")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })

  if (error) {
    if (isMissingBooksSchemaError(error)) {
      return [...DEFAULT_BOOKS]
    }
    throw error
  }

  return (data ?? []).map((row) => mapBookRow(row as BookQueryRow))
}

export async function fetchBookById(
  supabase: DbClient,
  bookId: string
): Promise<BookItem | null> {
  const { data, error } = await supabase
    .from("books")
    .select("id, title, description, tab_id, sort_order, book_tabs(id, name)")
    .eq("id", bookId)
    .maybeSingle()

  if (error) {
    if (isMissingBooksSchemaError(error)) {
      return DEFAULT_BOOKS.find((book) => book.id === bookId) ?? null
    }
    if (error.code === "22P02") {
      return null
    }
    throw error
  }

  return data ? mapBookRow(data as BookQueryRow) : null
}

export async function createBook(
  supabase: DbClient,
  input: {
    title: string
    tabId: string | null
    description?: string
    sortOrder?: number
  }
): Promise<BookItem> {
  const trimmedTitle = input.title.trim()
  if (!trimmedTitle) {
    throw new Error("책 제목을 입력해 주세요.")
  }

  let sortOrder = input.sortOrder
  if (sortOrder === undefined) {
    const { data: lastBook } = await supabase
      .from("books")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle()
    sortOrder = (lastBook?.sort_order ?? -1) + 1
  }

  const { data, error } = await supabase
    .from("books")
    .insert({
      title: trimmedTitle,
      tab_id: input.tabId,
      description: input.description?.trim() ?? "",
      sort_order: sortOrder,
    })
    .select("id, title, description, tab_id, sort_order, book_tabs(id, name)")
    .single()

  if (error) {
    throw error
  }

  return mapBookRow(data as BookQueryRow)
}

export async function updateBookTab(
  supabase: DbClient,
  bookId: string,
  tabId: string | null
): Promise<BookItem> {
  const { data, error } = await supabase
    .from("books")
    .update({ tab_id: tabId })
    .eq("id", bookId)
    .select("id, title, description, tab_id, sort_order, book_tabs(id, name)")
    .single()

  if (error) {
    throw error
  }

  return mapBookRow(data as BookQueryRow)
}

export async function renameBook(
  supabase: DbClient,
  bookId: string,
  title: string
): Promise<void> {
  const trimmedTitle = title.trim()
  if (!trimmedTitle) {
    throw new Error("책 제목을 입력해 주세요.")
  }

  const { error } = await supabase
    .from("books")
    .update({ title: trimmedTitle })
    .eq("id", bookId)

  if (error) {
    throw error
  }
}

export async function deleteBook(
  supabase: DbClient,
  bookId: string
): Promise<void> {
  const { error } = await supabase.from("books").delete().eq("id", bookId)

  if (error) {
    throw error
  }
}
