import { Suspense } from "react"

import {
  HomeBoard,
  HomeSkeleton,
  HomeView,
} from "@/components/mobile/home-view"
import { fetchTaskRecords } from "@/lib/calendar-tasks"
import { fetchProjectSummaries } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

async function HomeBoardSection() {
  const supabase = await createClient()
  const [tasks, projects] = await Promise.all([
    fetchTaskRecords(supabase),
    fetchProjectSummaries(supabase),
  ])

  return <HomeBoard tasks={tasks} projects={projects} />
}

export default function MobileHomePage() {
  return (
    <HomeView>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeBoardSection />
      </Suspense>
    </HomeView>
  )
}
