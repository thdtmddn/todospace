"use client"

import { useState, type FormEvent } from "react"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import type { BookSubjectTab } from "@/types/books"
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
import {
  Tabs,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

interface BooksWorkspaceProps {
  initialSubjects: readonly BookSubjectTab[]
}

export function BooksWorkspace({ initialSubjects }: BooksWorkspaceProps) {
  const [subjects, setSubjects] = useState<BookSubjectTab[]>(() => [
    ...initialSubjects,
  ])
  const [activeTabId, setActiveTabId] = useState<string>(
    () => initialSubjects[0]?.id ?? ""
  )
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newSubjectName, setNewSubjectName] = useState("")

  const handleAddSubject = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = newSubjectName.trim()
    if (!trimmed) return

    const exists = subjects.some(
      (subject) => subject.name.toLowerCase() === trimmed.toLowerCase()
    )
    if (exists) {
      toast.error("이미 같은 이름의 탭이 있습니다", {
        description: trimmed,
      })
      return
    }

    const created: BookSubjectTab = {
      id: `subject-${crypto.randomUUID()}`,
      name: trimmed,
    }

    setSubjects((current) => [...current, created])
    setActiveTabId(created.id)
    setNewSubjectName("")
    setAddDialogOpen(false)
    toast.success("새 탭을 추가했습니다", {
      description: trimmed,
    })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background px-14 pt-12 pb-8">
      <h1 className="shrink-0 text-[32px] leading-tight font-bold tracking-tight text-foreground">
        Books
      </h1>

      <Tabs
        value={activeTabId}
        onValueChange={(value) => {
          if (typeof value === "string") {
            setActiveTabId(value)
          }
        }}
        className="mt-7 flex min-h-0 w-full flex-1 flex-col gap-6"
      >
        <div className="flex w-full shrink-0 items-start justify-between gap-4">
          <TabsList
            variant="line"
            aria-label="과목 선택"
            className="max-w-full justify-start gap-1 overflow-x-auto p-0 group-data-horizontal/tabs:h-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {subjects.map((subject) => (
              <TabsTrigger
                key={subject.id}
                value={subject.id}
                className="h-auto flex-none cursor-pointer px-4 pt-2 pb-3.5 text-sm font-medium"
              >
                {subject.name}
              </TabsTrigger>
            ))}
            <TabsIndicator renderBeforeHydration />
          </TabsList>

          <Button
            type="button"
            variant="outline"
            size="default"
            className="mt-0.5 shrink-0"
            onClick={() => setAddDialogOpen(true)}
          >
            <PlusIcon aria-hidden="true" />
            <span>추가</span>
          </Button>
        </div>

        {subjects.map((subject) => (
          <TabsContent
            key={subject.id}
            value={subject.id}
            aria-label={`${subject.name} 책장`}
            className="min-h-0 flex-1"
          />
        ))}
      </Tabs>

      <Dialog
        open={addDialogOpen}
        onOpenChange={(open) => {
          setAddDialogOpen(open)
          if (!open) {
            setNewSubjectName("")
          }
        }}
      >
        <DialogContent
          overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
          className="sm:max-w-sm"
        >
          <form onSubmit={handleAddSubject} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>새 탭 추가</DialogTitle>
              <DialogDescription>
                Books에서 분류할 과목 또는 주제 이름을 입력해 주세요.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-book-subject-name">탭 이름</Label>
              <Input
                id="new-book-subject-name"
                value={newSubjectName}
                onChange={(event) => setNewSubjectName(event.target.value)}
                placeholder="예: 세계사, 물리학, 프로그래밍"
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
              >
                취소
              </Button>
              <Button type="submit" disabled={!newSubjectName.trim()}>
                추가
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
