import { FolderKanbanIcon } from "lucide-react"

import { ProjectProgressCard } from "@/components/home/project-progress-card"
import { PromptInput } from "@/components/home/prompt-input"
import { Badge } from "@/components/reui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { getProjectSummaries } from "@/lib/projects"

export default function HomePage() {
  const projects = getProjectSummaries()

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center px-6">
      <section className="mx-auto flex w-full max-w-2xl shrink-0 flex-col items-center gap-6 pt-10 pb-6 text-center">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            안녕하세요, 오늘 어떤 작업을 시작할까요?
          </h1>
          <p className="text-sm text-muted-foreground">
            복잡한 설정 없이 할 일을 입력하고 프로젝트별 진행도를 한눈에 확인하세요.
          </p>
        </div>

        <PromptInput />
      </section>

      <section
        aria-label="프로젝트 작업 진행도"
        className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 pb-6"
      >
        <div className="flex shrink-0 items-center gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            진행 중인 프로젝트
          </h2>
          <Badge variant="outline">{projects.length}</Badge>
        </div>

        {projects.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderKanbanIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>아직 프로젝트가 없습니다</EmptyTitle>
              <EmptyDescription>
                위 프롬프트 입력창에 첫 할 일이나 프로젝트를 입력해 보세요.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ScrollArea className="min-h-0 flex-1 overflow-hidden">
            <div className="grid grid-cols-1 gap-4 pr-3 pb-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <ProjectProgressCard key={project.id} project={project} />
              ))}
            </div>
          </ScrollArea>
        )}
      </section>
    </div>
  )
}
