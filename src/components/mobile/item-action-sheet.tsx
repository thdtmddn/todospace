"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FolderOpenIcon, PencilIcon, Trash2Icon } from "lucide-react"

import { DeleteItemDialog, RenameItemDialog } from "@/components/item-dialogs"
import { BottomSheet } from "@/components/mobile/bottom-sheet"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useAppPathname } from "@/hooks/use-app-pathname"
import { useItemActions, type ItemKind } from "@/hooks/use-item-actions"

type Item = { kind: ItemKind; id: string; name: string }

const ROW_CLASS_NAME = "h-12 w-full justify-start gap-3 px-3 text-[15px]"

/** Book·Project의 열기·이름 변경·삭제. PC 사이드바의 우클릭 메뉴와 같다. */
export function ItemActionSheet({
  item,
  open,
  onOpenChange,
}: {
  item: Item
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { href } = useItemActions(item)
  const router = useRouter()
  // 그 항목의 화면에서 부르면 '열기'는 필요 없다.
  const isCurrent = useAppPathname() === href
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null)

  const run = (action: () => void) => {
    onOpenChange(false)
    action()
  }

  return (
    <>
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={item.name}
        description="이름을 바꾸거나 삭제할 수 있는 메뉴"
      >
        <div className="flex flex-col gap-1 px-2 pt-2 pb-3">
          {isCurrent ? null : (
            <Button
              type="button"
              variant="ghost"
              className={ROW_CLASS_NAME}
              onClick={() => run(() => router.push(href))}
            >
              <FolderOpenIcon aria-hidden="true" />
              열기
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className={ROW_CLASS_NAME}
            onClick={() => run(() => setDialog("rename"))}
          >
            <PencilIcon aria-hidden="true" />
            이름 변경
          </Button>
          <Separator className="my-1" />
          <Button
            type="button"
            variant="ghost"
            className={`${ROW_CLASS_NAME} text-destructive hover:text-destructive`}
            onClick={() => run(() => setDialog("delete"))}
          >
            <Trash2Icon aria-hidden="true" />
            삭제
          </Button>
        </div>
      </BottomSheet>

      <RenameItemDialog
        item={item}
        open={dialog === "rename"}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDialog(null)
        }}
      />
      <DeleteItemDialog
        item={item}
        open={dialog === "delete"}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDialog(null)
        }}
      />
    </>
  )
}
