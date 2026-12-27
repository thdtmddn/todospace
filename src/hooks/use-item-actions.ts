"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useAppPathname } from "@/hooks/use-app-pathname"
import { deleteBook, renameBook } from "@/lib/books"
import { deleteProject, updateProject } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"

const KINDS = {
  book: {
    label: "Book",
    basePath: "/books",
    deleteNotice: "이 작업은 되돌릴 수 없습니다.",
    rename: (id: string, name: string) => renameBook(createClient(), id, name),
    remove: (id: string) => deleteBook(createClient(), id),
  },
  project: {
    label: "프로젝트",
    basePath: "/projects",
    deleteNotice:
      "연결된 할 일은 삭제되지 않고 프로젝트 연결만 해제됩니다. 이 작업은 되돌릴 수 없습니다.",
    rename: (id: string, name: string) =>
      updateProject(createClient(), id, { name }),
    remove: (id: string) => deleteProject(createClient(), id),
  },
}

export type ItemKind = "book" | "project"

/** Book·Project의 이름 변경과 삭제. 성공하면 true를 돌려준다. */
export function useItemActions({
  kind,
  id,
  name,
}: {
  kind: ItemKind
  id: string
  name: string
}) {
  const { label, basePath, deleteNotice, rename, remove } = KINDS[kind]
  const href = `${basePath}/${id}`
  const router = useRouter()
  const pathname = useAppPathname()
  const [isPending, setIsPending] = useState(false)

  return {
    label,
    href,
    deleteNotice,
    isPending,
    async rename(nextName: string): Promise<boolean> {
      const trimmed = nextName.trim()
      if (!trimmed || isPending) return false

      setIsPending(true)
      try {
        await rename(id, trimmed)
        toast.success("이름을 변경했습니다", { description: trimmed })
        router.refresh()
        return true
      } catch {
        toast.error("이름 변경에 실패했습니다")
        return false
      } finally {
        setIsPending(false)
      }
    },
    async remove(): Promise<boolean> {
      if (isPending) return false

      setIsPending(true)
      try {
        await remove(id)
        toast.success(`${label}을(를) 삭제했습니다`, { description: name })
        // 지운 항목의 화면에 있었으면 목록으로 나간다.
        if (pathname === href) {
          router.push(basePath)
        }
        router.refresh()
        return true
      } catch {
        toast.error("삭제에 실패했습니다")
        return false
      } finally {
        setIsPending(false)
      }
    },
  }
}
