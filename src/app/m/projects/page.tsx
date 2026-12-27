import { Suspense } from "react"

import { ProjectList, ProjectsView } from "@/components/mobile/project-list"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchProjectSummaries } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

function ProjectsSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-4 py-2">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  )
}

async function ProjectsDataSection() {
  const supabase = await createClient()
  const projects = await fetchProjectSummaries(supabase)

  return <ProjectList projects={projects} />
}

export default function MobileProjectsPage() {
  return (
    <ProjectsView>
      <Suspense fallback={<ProjectsSkeleton />}>
        <ProjectsDataSection />
      </Suspense>
    </ProjectsView>
  )
}
