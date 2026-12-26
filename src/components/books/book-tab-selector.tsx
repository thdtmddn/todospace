"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronsUpDownIcon } from "lucide-react"
import { toast } from "sonner"

import { isMissingBooksSchemaError, updateBookTab } from "@/lib/books"
import { createClient } from "@/lib/supabase/client"
import type { BookSubjectTab } from "@/types/books"
import { Badge } from "@/components/reui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const NO_TAB_VALUE = "__none__"

interface BookTabSelectorProps {
  bookId: string
  initialTabId: string | null
  tabs: readonly BookSubjectTab[]
}

export function BookTabSelector({
  bookId,
  initialTabId,
  tabs,
}: BookTabSelectorProps) {
  const router = useRouter()
  const [tabId, setTabId] = useState<string | null>(initialTabId)
  const [isUpdating, setIsUpdating] = useState(false)

  const currentTab = tabs.find((tab) => tab.id === tabId)

  const handleChangeTab = async (nextValue: string) => {
    const nextTabId = nextValue === NO_TAB_VALUE ? null : nextValue
    if (nextTabId === tabId || isUpdating) return

    const previousTabId = tabId
    setTabId(nextTabId)
    setIsUpdating(true)

    try {
      const updated = await updateBookTab(createClient(), bookId, nextTabId)
      toast.success("소속 탭을 변경했습니다", {
        description: updated.tabName ?? "미지정",
      })
      router.refresh()
    } catch (error) {
      setTabId(previousTabId)
      if (isMissingBooksSchemaError(error)) {
        toast.error("Books DB 테이블이 아직 생성되지 않았습니다", {
          description:
            "supabase/migrations/20261226160000_create_book_tabs_and_books.sql을 실행해 주세요.",
        })
      } else {
        toast.error("소속 탭 변경에 실패했습니다")
      }
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        nativeButton={false}
        render={
          <button
            type="button"
            disabled={isUpdating}
            aria-label="책 소속 탭 변경"
            className="inline-flex cursor-pointer items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
          />
        }
      >
        <Badge variant="outline" className="gap-1">
          <span>{currentTab?.name ?? "탭 미지정"}</span>
          <ChevronsUpDownIcon className="size-3 opacity-60" aria-hidden="true" />
        </Badge>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="start" className="w-auto min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>소속 탭</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={tabId ?? NO_TAB_VALUE}
            onValueChange={handleChangeTab}
          >
            <DropdownMenuRadioItem value={NO_TAB_VALUE}>
              선택 안 함
            </DropdownMenuRadioItem>
            {tabs.map((tab) => (
              <DropdownMenuRadioItem key={tab.id} value={tab.id}>
                {tab.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
