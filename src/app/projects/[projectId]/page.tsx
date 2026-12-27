import { Suspense } from "react"
import { notFound } from "next/navigation"
import { CalendarCheck2Icon } from "lucide-react"

import { ProjectTaskList } from "@/components/projects/project-task-list"
import { Badge } from "@/components/reui/badge"
import { HideDoneToggle } from "@/components/tasks/hide-done-toggle"
import { QuickAddInput } from "@/components/tasks/quick-add-input"
import {
  Empty,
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
import { countTaskLeaves } from "@/lib/subtasks"
import { createClient } from "@/lib/supabase/server"

const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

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
  // uuid 모양이 아닌 주소는 조회하면 DB 오류가 나므로 먼저 거른다.
  if (!UUID_PATTERN.test(projectId)) {
    notFound()
  }
  const supabase = await createClient()
  const [project, projects, tasks] = await Promise.all([
    fetchProjectById(supabase, projectId),
    fetchProjects(supabase),
    fetchProjectTasks(supabase, projectId),
  ])

  if (!project) {
    notFound()
  }

  // 홈의 프로젝트 카드와 같이 최하위 항목을 센다(D11).
  const leaves = tasks.map(countTaskLeaves)
  const total = leaves.reduce((sum, counts) => sum + counts.total, 0)
  const completed = leaves.reduce((sum, counts) => sum + counts.completed, 0)
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden bg-background px-14 pt-12 pb-8">
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight text-foreground">
          {project.name}
        </h1>
        <Badge variant="outline" className="tabular-nums">
          완료 {completed} / {total} · {progress}%
        </Badge>
        <HideDoneToggle tasks={tasks} className="ml-auto" />
      </div>

      <QuickAddInput
        key={project.id}
        projectId={project.id}
        compact
        placeholder="이 프로젝트에 할 일 추가"
        className="shrink-0"
      />

      {tasks.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Empty className="max-w-md border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarCheck2Icon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>연결된 할 일이 없습니다</EmptyTitle>
              <EmptyDescription>
                위 입력칸에 할 일을 적고 Enter를 누르면 추가됩니다.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <ProjectTaskList
            key={project.id}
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
