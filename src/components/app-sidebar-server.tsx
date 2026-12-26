import { AppSidebar } from "@/components/app-sidebar"
import { fetchBooks, fetchBookTabs } from "@/lib/books"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

export async function AppSidebarServer() {
  const supabase = await createClient()
  const [books, bookTabs, projects] = await Promise.all([
    fetchBooks(supabase),
    fetchBookTabs(supabase),
    fetchProjects(supabase),
  ])

  return (
    <AppSidebar
      initialBooks={books}
      initialBookTabs={bookTabs}
      initialProjects={projects}
    />
  )
}
