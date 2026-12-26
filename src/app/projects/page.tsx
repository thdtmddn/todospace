import { Suspense } from "react"
import Link from "next/link"
import { FolderKanbanIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

function ProjectsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton className="h-17 w-full rounded-xl" />
      <Skeleton className="h-17 w-full rounded-xl" />
      <Skeleton className="h-17 w-full rounded-xl" />
    </div>
  )
}

async function ProjectsDataSection() {
  const supabase = await createClient()
  const projects = await fetchProjects(supabase)

  if (projects.length === 0) {
    return (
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
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <Link
          key={project.id}
          href={`/projects/${project.id}`}
          className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <Card className="h-full border border-border ring-0 transition-colors hover:bg-accent/40">
            <CardContent className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <FolderKanbanIcon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                {project.name}
              </span>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  )
}

export default function ProjectsPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-hidden bg-background px-14 pt-12 pb-8">
      <h1 className="shrink-0 text-[32px] leading-tight font-bold tracking-tight text-foreground">
        Projects
      </h1>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Suspense fallback={<ProjectsSkeleton />}>
          <ProjectsDataSection />
        </Suspense>
      </div>
    </div>
  )
}
