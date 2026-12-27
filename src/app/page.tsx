import { Suspense } from "react"
import { FolderKanbanIcon } from "lucide-react"

import { TaskColumnSkeleton } from "@/components/home/home-skeleton"
import { HomeTasks } from "@/components/home/home-tasks"
import { ProjectProgressCard } from "@/components/home/project-progress-card"
import { PromptInput } from "@/components/home/prompt-input"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchTaskRecords } from "@/lib/calendar-tasks"
import { fetchProjectSummaries } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

/** 왼쪽은 작업 목록, 오른쪽은 프로젝트. 좁으면 한 열이고 작업이 먼저. */
const BOARD_CLASS_NAME =
  "grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]"

function BoardSkeleton() {
  return (
    <div className={BOARD_CLASS_NAME}>
      <TaskColumnSkeleton />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    </div>
  )
}

async function HomeBoardSection() {
  const supabase = await createClient()
  const [tasks, projects] = await Promise.all([
    fetchTaskRecords(supabase),
    fetchProjectSummaries(supabase),
  ])

  return (
    <div className={BOARD_CLASS_NAME}>
      <HomeTasks tasks={tasks} projects={projects} />

      <section
        aria-label="프로젝트 작업 진행도"
        className="flex min-w-0 flex-col gap-3"
      >
        <div className="flex h-7 items-center gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            진행 중인 프로젝트
          </h2>
          <span className="text-sm text-muted-foreground tabular-nums">
            {projects.length}
          </span>
        </div>

        {projects.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderKanbanIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>아직 프로젝트가 없습니다</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-col gap-4">
            {projects.map((project) => (
              <ProjectProgressCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function HomePage() {
  return (
    <ScrollArea className="min-h-0 flex-1 overflow-hidden">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-7 pt-6 text-center">
          <h1 className="text-2xl font-light tracking-tight break-keep text-foreground sm:text-3xl">
            안녕하세요, 오늘 어떤 작업을 시작할까요?
          </h1>
          <PromptInput />
        </div>

        <Suspense fallback={<BoardSkeleton />}>
          <HomeBoardSection />
        </Suspense>
      </div>
    </ScrollArea>
  )
}
