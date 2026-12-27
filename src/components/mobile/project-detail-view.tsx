"use client"

import { CalendarCheck2Icon } from "lucide-react"

import { HideDoneButton } from "@/components/mobile/hide-done-button"
import { ItemMenuButton } from "@/components/mobile/item-menu-button"
import { MobileHeader } from "@/components/mobile/mobile-header"
import {
  MobileTaskList,
  MobileTaskListProvider,
} from "@/components/mobile/mobile-task-list"
import { ProgressBar } from "@/components/mobile/project-chips"
import { QuickAddInput } from "@/components/tasks/quick-add-input"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { useTaskList } from "@/hooks/use-task-list"
import { countTaskLeaves } from "@/lib/subtasks"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

function ProjectTasks() {
  // 저장 중인 변경까지 진행도에 반영한다.
  const { tasks } = useTaskList()
  // 홈의 프로젝트 칩과 같이 최하위 항목을 센다(D11).
  const leaves = tasks.map(countTaskLeaves)
  const total = leaves.reduce((sum, counts) => sum + counts.total, 0)
  const completed = leaves.reduce((sum, counts) => sum + counts.completed, 0)
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <>
      <div className="flex min-h-11 shrink-0 items-center gap-3 border-b px-4">
        <ProgressBar value={progress} className="h-1.5 flex-1" />
        <span className="text-xs text-muted-foreground tabular-nums">
          완료 {completed} / {total} · {progress}%
        </span>
        <HideDoneButton tasks={tasks} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {tasks.length === 0 ? (
          <div className="p-4">
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarCheck2Icon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>연결된 할 일이 없습니다</EmptyTitle>
                <EmptyDescription>
                  아래 입력칸에 할 일을 적고 Enter를 누르면 추가됩니다.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          <MobileTaskList showDate />
        )}
      </div>
    </>
  )
}

export function ProjectDetailView({
  project,
  projects,
  tasks,
}: {
  project: ProjectItem
  projects: ProjectItem[]
  tasks: TaskRecord[]
}) {
  return (
    <>
      <MobileHeader
        title={project.name}
        backHref="/projects"
        actions={
          <ItemMenuButton
            item={{ kind: "project", id: project.id, name: project.name }}
          />
        }
      />
      <MobileTaskListProvider
        key={project.id}
        tasks={tasks}
        projects={projects}
      >
        <ProjectTasks />
      </MobileTaskListProvider>
      <div className="shrink-0 border-t px-4 py-2">
        <QuickAddInput
          key={project.id}
          projectId={project.id}
          compact
          placeholder="이 프로젝트에 할 일 추가"
        />
      </div>
    </>
  )
}
