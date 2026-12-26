import { SiteHeader } from "@/components/site-header"
import { fetchBooks } from "@/lib/books"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

export async function SiteHeaderServer() {
  const supabase = await createClient()
  const [books, projects] = await Promise.all([
    fetchBooks(supabase),
    fetchProjects(supabase),
  ])

  return <SiteHeader books={books} projects={projects} />
}
