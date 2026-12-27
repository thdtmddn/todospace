"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import {
  ExternalLinkIcon,
  FolderOpenIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"

import { DeleteItemDialog, RenameItemDialog } from "@/components/item-dialogs"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { SidebarMenuItem } from "@/components/ui/sidebar"
import { useItemActions, type ItemKind } from "@/hooks/use-item-actions"

interface SidebarItemMenuProps {
  kind: ItemKind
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
  const item = { kind, id, name }
  const { href } = useItemActions(item)
  const router = useRouter()
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null)

  const closeDialog = () => setDialog(null)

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
              onClick={() => setDialog("rename")}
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

      <RenameItemDialog
        item={item}
        open={dialog === "rename"}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
      />
      <DeleteItemDialog
        item={item}
        open={dialog === "delete"}
        onOpenChange={(open) => {
          if (!open) closeDialog()
        }}
      />
    </>
  )
}
