"use client"

import { useState, type ReactNode } from "react"
import { ChevronRightIcon, FolderKanbanIcon, PlusIcon } from "lucide-react"

import { NewProjectDialog } from "@/components/create-dialogs"
import { ItemRow } from "@/components/mobile/item-row"
import { MobileHeader } from "@/components/mobile/mobile-header"
import { ProgressBar } from "@/components/mobile/project-chips"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import type { ProjectProgressSummary } from "@/types/project"

/** 머리(새 프로젝트 +)와 스크롤 영역 */
export function ProjectsView({ children }: { children: ReactNode }) {
  const [creating, setCreating] = useState(false)

  return (
    <>
      <MobileHeader
        title="프로젝트"
        actions={
          <Button
            type="button"
            variant="ghost"
            className="size-11"
            aria-label="새 프로젝트"
            onClick={() => setCreating(true)}
          >
            <PlusIcon className="size-5" aria-hidden="true" />
          </Button>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
      <NewProjectDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

export function ProjectList({
  projects,
}: {
  projects: ProjectProgressSummary[]
}) {
  if (projects.length === 0) {
    return (
      <div className="p-4">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderKanbanIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>아직 프로젝트가 없습니다</EmptyTitle>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <ul>
      {projects.map((project) => (
        <li key={project.id}>
          <ItemRow
            item={{ kind: "project", id: project.id, name: project.name }}
            href={`/projects/${project.id}`}
            leading={
              <FolderKanbanIcon className="size-5" aria-hidden="true" />
            }
            meta={
              <span className="flex items-center gap-2">
                <ProgressBar value={project.progress} className="flex-1" />
                {/* 폭을 맞춰 줄마다 막대 끝이 가지런하게 한다. */}
                <span className="min-w-20 text-right tabular-nums">
                  완료 {project.completedTasks} / {project.totalTasks}
                </span>
              </span>
            }
            trailing={
              <ChevronRightIcon
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            }
          />
        </li>
      ))}
    </ul>
  )
}
