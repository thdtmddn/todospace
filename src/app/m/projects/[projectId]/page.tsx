import { Suspense } from "react"
import { notFound } from "next/navigation"

import { MobileHeader } from "@/components/mobile/mobile-header"
import { ProjectDetailView } from "@/components/mobile/project-detail-view"
import { Skeleton } from "@/components/ui/skeleton"
import {
  fetchProjectById,
  fetchProjects,
  fetchProjectTasks,
} from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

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

  return (
    <ProjectDetailView project={project} projects={projects} tasks={tasks} />
  )
}

export default function MobileProjectDetailPage({
  params,
}: PageProps<"/m/projects/[projectId]">) {
  return (
    <Suspense
      fallback={
        <MobileHeader
          title={<Skeleton className="h-5 w-40" />}
          backHref="/projects"
        />
      }
    >
      <ProjectDetailSection params={params} />
    </Suspense>
  )
}
