import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CalendarCheck2Icon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { fetchProjectById, fetchProjectTasks } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"
import { TASK_STATUS_LABEL, type TaskStatus } from "@/types/calendar"

const STATUS_BADGE_VARIANT: Record<
  TaskStatus,
  "outline" | "info-light" | "warning-light" | "success-light"
> = {
  todo: "outline",
  in_progress: "info-light",
  in_review: "warning-light",
  done: "success-light",
}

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
  const [project, tasks] = await Promise.all([
    fetchProjectById(supabase, projectId),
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
          <div className="flex flex-col gap-2 pr-3 pb-4">
            {tasks.map((task) => (
              <Card key={task.id} size="sm" className="border border-border ring-0">
                <CardContent className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={
                        task.status === "done"
                          ? "truncate text-sm font-medium text-muted-foreground line-through"
                          : "truncate text-sm font-medium text-foreground"
                      }
                    >
                      {task.title}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {task.scheduledDate}
                    </span>
                  </div>
                  <Badge variant={STATUS_BADGE_VARIANT[task.status]}>
                    {TASK_STATUS_LABEL[task.status]}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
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
