"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  ExternalLinkIcon,
  FolderOpenIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { deleteBook, renameBook } from "@/lib/books"
import { deleteProject, updateProject } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SidebarMenuItem } from "@/components/ui/sidebar"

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

const OVERLAY_CLASS_NAME =
  "bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"

interface SidebarItemMenuProps {
  kind: keyof typeof KINDS
  id: string
  name: string
  children: ReactNode
}

/** 사이드바의 Book·Project 항목. 우클릭하면 열기·이름 변경·삭제 메뉴가 뜬다. */
export function SidebarItemMenu({
  kind,
  id,
  name,
  children,
}: SidebarItemMenuProps) {
  const { label, basePath, deleteNotice, rename, remove } = KINDS[kind]
  const href = `${basePath}/${id}`
  const router = useRouter()
  const pathname = usePathname()
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null)
  const [draftName, setDraftName] = useState(name)
  const [isPending, setIsPending] = useState(false)

  const closeDialog = () => setDialog(null)

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = draftName.trim()
    if (!trimmed || isPending) return

    setIsPending(true)
    try {
      await rename(id, trimmed)
      toast.success("이름을 변경했습니다", { description: trimmed })
      closeDialog()
      router.refresh()
    } catch {
      toast.error("이름 변경에 실패했습니다")
    } finally {
      setIsPending(false)
    }
  }

  const handleDelete = async () => {
    if (isPending) return

    setIsPending(true)
    try {
      await remove(id)
      toast.success(`${label}을(를) 삭제했습니다`, { description: name })
      closeDialog()
      if (pathname === href) {
        router.push(basePath)
      }
      router.refresh()
    } catch {
      toast.error("삭제에 실패했습니다")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={<SidebarMenuItem />}>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent className="min-w-40">
          <ContextMenuGroup>
            <ContextMenuItem onClick={() => router.push(href)}>
              <FolderOpenIcon aria-hidden="true" />
              열기
            </ContextMenuItem>
            <ContextMenuItem
              onClick={() => window.open(href, "_blank", "noopener")}
            >
              <ExternalLinkIcon aria-hidden="true" />새 탭에서 열기
            </ContextMenuItem>
            <ContextMenuItem
              onClick={() => {
                setDraftName(name)
                setDialog("rename")
              }}
            >
              <PencilIcon aria-hidden="true" />
              이름 변경
            </ContextMenuItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
          <ContextMenuItem
            variant="destructive"
            onClick={() => setDialog("delete")}
          >
            <Trash2Icon aria-hidden="true" />
            삭제
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <Dialog
        open={dialog === "rename"}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
      >
        <DialogContent
          overlayClassName={OVERLAY_CLASS_NAME}
          className="sm:max-w-sm"
        >
          <form onSubmit={handleRename} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>이름 변경</DialogTitle>
              <DialogDescription>
                {label}의 새 이름을 입력해 주세요.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`rename-${id}`}>이름</Label>
              <Input
                id={`rename-${id}`}
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                onFocus={(event) => event.target.select()}
                autoFocus
                disabled={isPending}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeDialog}
                disabled={isPending}
              >
                취소
              </Button>
              <Button type="submit" disabled={!draftName.trim() || isPending}>
                변경
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "delete"}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
      >
        <DialogContent
          overlayClassName={OVERLAY_CLASS_NAME}
          className="sm:max-w-sm"
        >
          <DialogHeader>
            <DialogTitle>{label} 삭제</DialogTitle>
            <DialogDescription>
              &apos;{name}&apos;을(를) 삭제할까요? {deleteNotice}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isPending}
            >
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              삭제
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
