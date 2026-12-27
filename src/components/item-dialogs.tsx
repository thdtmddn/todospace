"use client"

import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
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
import { useItemActions, type ItemKind } from "@/hooks/use-item-actions"

const OVERLAY_CLASS_NAME =
  "bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"

interface ItemDialogProps {
  item: { kind: ItemKind; id: string; name: string }
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RenameItemDialog({
  item,
  open,
  onOpenChange,
}: ItemDialogProps) {
  const { label, isPending, rename } = useItemActions(item)
  const [draftName, setDraftName] = useState(item.name)
  // 열 때마다 지금 이름에서 시작한다.
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (open) setDraftName(item.name)
  }

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await rename(draftName)) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            <Label htmlFor={`rename-${item.id}`}>이름</Label>
            <Input
              id={`rename-${item.id}`}
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              onFocus={(event) => event.target.select()}
              autoFocus
              disabled={isPending}
              className="mobile:h-11 mobile:text-base"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="mobile:h-11"
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={!draftName.trim() || isPending}
              className="mobile:h-11"
            >
              변경
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteItemDialog({
  item,
  open,
  onOpenChange,
}: ItemDialogProps) {
  const { label, deleteNotice, isPending, remove } = useItemActions(item)

  const handleDelete = async () => {
    if (await remove()) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName={OVERLAY_CLASS_NAME}
        className="sm:max-w-sm"
      >
        <DialogHeader>
          <DialogTitle>{label} 삭제</DialogTitle>
          <DialogDescription>
            &apos;{item.name}&apos;을(를) 삭제할까요? {deleteNotice}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="mobile:h-11"
          >
            취소
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
            className="mobile:h-11"
          >
            삭제
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
