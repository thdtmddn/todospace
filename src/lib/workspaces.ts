export interface Workspace {
  id: string
  name: string
  plan: string
  initials: string
}

export const WORKSPACES: Workspace[] = [
  {
    id: "workspace-ai",
    name: "Workspace w/AI",
    plan: "Personal",
    initials: "WA",
  },
  {
    id: "school",
    name: "학교활동",
    plan: "Personal",
    initials: "SC",
  },
  {
    id: "personal",
    name: "TodoSpace 개인",
    plan: "Free",
    initials: "TS",
  },
]
