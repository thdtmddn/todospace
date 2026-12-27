"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeftIcon } from "lucide-react"

import { useMobileShell } from "@/components/mobile/mobile-shell"
import { TaskDetailSheet } from "@/components/mobile/task-detail-sheet"
import { SearchPanel } from "@/components/search/search-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { useTaskActions } from "@/hooks/use-task-actions"
import { taskRecordToCalendarEvent } from "@/lib/calendar-tasks"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

/** 화면 전체를 쓰는 검색과, 고른 작업을 여는 상세창. */
export function MobileSearch() {
  const router = useRouter()
  const { searchOpen, setSearchOpen } = useMobileShell()
  const { saveFromDialog } = useTaskActions()
  const inputRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<{
    task: TaskRecord
    projects: ProjectItem[]
  } | null>(null)

  return (
    <>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent
          showCloseButton={false}
          initialFocus={inputRef}
          // 키보드가 열리면 --app-height만큼만 써서 결과가 가려지지 않는다.
          className="top-0 left-0 flex h-(--app-height,100dvh) max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] ring-0 sm:max-w-none data-open:zoom-in-100 data-closed:zoom-out-100 motion-reduce:animate-none"
        >
          <DialogTitle className="sr-only">검색</DialogTitle>
          <DialogDescription className="sr-only">
            작업과 프로젝트를 찾아 엽니다.
          </DialogDescription>
          {/* 열 때마다 새로 마운트되어 최신 데이터를 읽는다. */}
          <SearchPanel
            inputRef={inputRef}
            fullScreen
            leading={
              <Button
                type="button"
                variant="ghost"
                className="-ml-3 size-11 shrink-0"
                aria-label="검색 닫기"
                onClick={() => setSearchOpen(false)}
              >
                <ChevronLeftIcon className="size-6" aria-hidden="true" />
              </Button>
            }
            onSelectTask={(task, projects) => {
              setSearchOpen(false)
              setEditing({ task, projects })
            }}
            onSelectProject={(project) => {
              setSearchOpen(false)
              router.push(`/projects/${project.id}`)
            }}
          />
        </DialogContent>
      </Dialog>
      <TaskDetailSheet
        task={editing ? taskRecordToCalendarEvent(editing.task) : null}
        projects={editing?.projects ?? []}
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        onSave={saveFromDialog}
      />
    </>
  )
}
