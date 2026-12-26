import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CalendarCheck2Icon } from "lucide-react"

import { ProjectTaskList } from "@/components/projects/project-task-list"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  fetchProjectById,
  fetchProjects,
  fetchProjectTasks,
} from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

function ProjectDetailSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 bg-background px-14 pt-12 pb-8">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-20" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    </div>
  )
}

async function ProjectDetailSection({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = await params
  const supabase = await createClient()
  const [project, projects, tasks] = await Promise.all([
    fetchProjectById(supabase, projectId),
    fetchProjects(supabase),
    fetchProjectTasks(supabase, projectId),
  ])

  if (!project) {
    notFound()
  }

  const completedCount = tasks.filter((task) => task.status === "done").length
  const progress =
    tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden bg-background px-14 pt-12 pb-8">
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight text-foreground">
          {project.name}
        </h1>
        <Badge variant="outline" className="tabular-nums">
          완료 {completedCount} / {tasks.length} · {progress}%
        </Badge>
      </div>

      {tasks.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Empty className="max-w-md border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarCheck2Icon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>연결된 할 일이 없습니다</EmptyTitle>
              <EmptyDescription>
                캘린더에서 할 일을 만들거나 열어 이 프로젝트에 연결해 보세요.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/calendar" />}
              >
                캘린더로 이동
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <ProjectTaskList
            project={project}
            projects={projects}
            tasks={tasks}
          />
        </ScrollArea>
      )}
    </div>
  )
}

export default function ProjectDetailPage({
  params,
}: PageProps<"/projects/[projectId]">) {
  return (
    <Suspense fallback={<ProjectDetailSkeleton />}>
      <ProjectDetailSection params={params} />
    </Suspense>
  )
}
