"use client"

import { AccountSheet } from "@/components/mobile/account-sheet"
import { MobileNewTask } from "@/components/mobile/mobile-new-task"
import { MobileSearch } from "@/components/mobile/mobile-search"
import type { ProjectItem } from "@/types/project"

/** 어느 화면에서나 여는 검색, 새 작업, 계정. */
export function MobileShellDialogs({ projects }: { projects: ProjectItem[] }) {
  return (
    <>
      <MobileSearch />
      <MobileNewTask projects={projects} />
      <AccountSheet />
    </>
  )
}
