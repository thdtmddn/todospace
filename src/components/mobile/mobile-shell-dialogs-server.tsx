import { MobileShellDialogs } from "@/components/mobile/mobile-shell-dialogs"
import { fetchProjects } from "@/lib/projects"
import { createClient } from "@/lib/supabase/server"

export async function MobileShellDialogsServer() {
  const supabase = await createClient()
  const projects = await fetchProjects(supabase)

  return <MobileShellDialogs projects={projects} />
}
