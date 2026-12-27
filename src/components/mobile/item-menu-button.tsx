"use client"

import { useState } from "react"
import { EllipsisIcon } from "lucide-react"

import { ItemActionSheet } from "@/components/mobile/item-action-sheet"
import { Button } from "@/components/ui/button"
import type { ItemKind } from "@/hooks/use-item-actions"

/** 상세 화면 머리의 ⋯ 버튼 */
export function ItemMenuButton({
  item,
}: {
  item: { kind: ItemKind; id: string; name: string }
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="size-11"
        aria-label="더보기"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <EllipsisIcon className="size-5" aria-hidden="true" />
      </Button>
      <ItemActionSheet item={item} open={open} onOpenChange={setOpen} />
    </>
  )
}
