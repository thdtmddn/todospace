"use client"

import type { ReactNode } from "react"
import { format } from "date-fns"
import { ko } from "date-fns/locale"

import { HideDoneButton } from "@/components/mobile/hide-done-button"
import { HomeComposer } from "@/components/mobile/home-composer"
import { MobileHeader } from "@/components/mobile/mobile-header"
import {
  MobileTaskList,
  MobileTaskListProvider,
} from "@/components/mobile/mobile-task-list"
import { ProjectChips } from "@/components/mobile/project-chips"
import { SectionHeader } from "@/components/mobile/section-header"
import { Skeleton } from "@/components/ui/skeleton"
import { useTaskList } from "@/hooks/use-task-list"
import { useToday } from "@/hooks/use-today"
import { parseDateKey } from "@/lib/date-key"
import { splitHomeTasks } from "@/lib/task-lists"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectProgressSummary } from "@/types/project"

/** 날짜 제목, 스크롤 영역, 아래에 붙은 입력창 */
export function HomeView({ children }: { children: ReactNode }) {
  const today = useToday()

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <MobileHeader
        title={
          today ? (
            format(parseDateKey(today), "M월 d일 EEEE", { locale: ko })
          ) : (
            <Skeleton className="h-5 w-32" />
          )
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
      <HomeComposer />
    </div>
  )
}

/** 작업 목록 자리. 데이터를 읽는 동안과 '오늘'을 알기 전에 보인다. */
export function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-4 py-2">
      <Skeleton className="h-6 w-20" />
      {[0, 1, 2, 3, 4].map((index) => (
        <Skeleton key={index} className="h-11 w-full" />
      ))}
    </div>
  )
}

function EmptyLine({ children }: { children: ReactNode }) {
  return (
    <p className="border-b border-border/60 px-4 py-2.5 text-[13px] text-muted-foreground">
      {children}
    </p>
  )
}

function TaskGroups() {
  const { tasks } = useTaskList()
  const today = useToday()

  // 서버는 사용자의 오늘을 모른다. 알기 전에는 나누지 않는다.
  if (!today) return <HomeSkeleton />

  const groups = splitHomeTasks(tasks, parseDateKey(today))
  const toggle = (
    <HideDoneButton
      tasks={[
        ...groups.overdue,
        ...groups.today,
        ...groups.upcoming,
        ...groups.undated,
      ]}
    />
  )
  const hasOverdue = groups.overdue.length > 0

  return (
    <>
      {hasOverdue ? (
        <section aria-label="지난 일">
          <SectionHeader
            title="지난 일"
            count={groups.overdue.length}
            tone="destructive"
            action={toggle}
          />
          <MobileTaskList
            tasks={groups.overdue}
            showProject
            showDate
            showLateDue
          />
        </section>
      ) : null}

      <section aria-label="오늘">
        <SectionHeader
          title="오늘"
          count={groups.today.length}
          action={hasOverdue ? null : toggle}
        />
        {groups.today.length > 0 ? (
          <MobileTaskList tasks={groups.today} showProject />
        ) : (
          <EmptyLine>오늘 할 일이 없습니다</EmptyLine>
        )}
      </section>

      <section aria-label="다음 할 일">
        <SectionHeader title="다음 할 일" count={groups.upcoming.length} />
        {groups.upcoming.length > 0 ? (
          <MobileTaskList
            tasks={groups.upcoming}
            showProject
            showDate
            keepOrder
          />
        ) : (
          <EmptyLine>앞으로 7일 안에 할 일이 없습니다</EmptyLine>
        )}
      </section>

      {groups.undated.length > 0 ? (
        <section aria-label="날짜 없음">
          <SectionHeader title="날짜 없음" count={groups.undated.length} />
          <MobileTaskList tasks={groups.undated} showProject />
        </section>
      ) : null}
    </>
  )
}

export function HomeBoard({
  tasks,
  projects,
}: {
  tasks: TaskRecord[]
  projects: ProjectProgressSummary[]
}) {
  return (
    <>
      <ProjectChips projects={projects} />
      <MobileTaskListProvider tasks={tasks} projects={projects}>
        <TaskGroups />
      </MobileTaskListProvider>
    </>
  )
}
