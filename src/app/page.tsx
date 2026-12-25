import { Suspense } from "react"
import { FolderKanbanIcon } from "lucide-react"

import { ProjectProgressCard } from "@/components/home/project-progress-card"
import { PromptInput } from "@/components/home/prompt-input"
import { Badge } from "@/components/reui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchProjectSummaries } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

function ProjectSectionSkeleton() {
  return (
    <section
      aria-label="프로젝트 작업 진행도"
      className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 pb-6"
    >
      <div className="flex shrink-0 items-center gap-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-8 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </section>
  )
}

async function ProjectProgressSection() {
  const supabase = await createClient()
  const projects = await fetchProjectSummaries(supabase)

  return (
    <section
      aria-label="프로젝트 작업 진행도"
      className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 pb-6"
    >
      <div className="flex shrink-0 items-center gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          진행 중인 프로젝트
        </h2>
        <Badge variant="outline">{projects.length}</Badge>
      </div>

      {projects.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderKanbanIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>아직 프로젝트가 없습니다</EmptyTitle>
            <EmptyDescription>
              사이드바의 &apos;새 Project&apos; 버튼으로 첫 프로젝트를 만들어 보세요.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <div className="grid grid-cols-1 gap-4 pr-3 pb-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectProgressCard key={project.id} project={project} />
            ))}
          </div>
        </ScrollArea>
      )}
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center px-6">
      <section className="mx-auto flex w-full max-w-2xl shrink-0 flex-col items-center gap-7 pt-28 pb-8 text-center sm:pt-32">
        <h1 className="text-2xl font-light tracking-tight text-foreground sm:text-3xl">
          안녕하세요, 오늘 어떤 작업을 시작할까요?
        </h1>

        <PromptInput />
      </section>

      <Suspense fallback={<ProjectSectionSkeleton />}>
        <ProjectProgressSection />
      </Suspense>
    </div>
  )
}
