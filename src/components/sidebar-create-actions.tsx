"use client"

import { useState } from "react"
import { PlusIcon } from "lucide-react"

import {
  NewBookDialog,
  NewProjectDialog,
} from "@/components/create-dialogs"
import { SidebarGroupAction } from "@/components/ui/sidebar"
import type { BookSubjectTab } from "@/types/books"

/** Books 제목에 마우스를 올리면 나타나는 새 Book 버튼과 팝업. */
export function NewBookAction({
  bookTabs,
}: {
  bookTabs: readonly BookSubjectTab[]
}) {
  const [newBookOpen, setNewBookOpen] = useState(false)

  return (
    <>
      <SidebarGroupAction
        type="button"
        aria-label="새 Book"
        title="새 Book"
        onClick={() => setNewBookOpen(true)}
        className="top-1.5 right-1 cursor-pointer opacity-0 transition-opacity group-hover/header:opacity-100 focus-visible:opacity-100"
      >
        <PlusIcon aria-hidden="true" />
      </SidebarGroupAction>

      <NewBookDialog
        bookTabs={bookTabs}
        open={newBookOpen}
        onOpenChange={setNewBookOpen}
      />
    </>
  )
}

/** Projects 제목에 마우스를 올리면 나타나는 새 Project 버튼과 팝업. */
export function NewProjectAction() {
  const [newProjectOpen, setNewProjectOpen] = useState(false)

  return (
    <>
      <SidebarGroupAction
        type="button"
        aria-label="새 Project"
        title="새 Project"
        onClick={() => setNewProjectOpen(true)}
        className="top-1.5 right-1 cursor-pointer opacity-0 transition-opacity group-hover/header:opacity-100 focus-visible:opacity-100"
      >
        <PlusIcon aria-hidden="true" />
      </SidebarGroupAction>

      <NewProjectDialog
        open={newProjectOpen}
        onOpenChange={setNewProjectOpen}
      />
    </>
  )
}
