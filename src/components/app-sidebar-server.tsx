import { AppSidebar } from "@/components/app-sidebar"
import { fetchBooks } from "@/lib/books"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

export async function AppSidebarServer() {
  const supabase = await createClient()
  const [books, projects] = await Promise.all([
    fetchBooks(supabase),
    fetchProjects(supabase),
  ])

  return (
    <AppSidebar
      initialBooks={books}
      initialProjects={projects}
    />
  )
}
