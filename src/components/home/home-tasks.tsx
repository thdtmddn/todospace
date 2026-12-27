"use client"

import type { ReactNode } from "react"

import { TaskColumnSkeleton } from "@/components/home/home-skeleton"
import { HideDoneToggle } from "@/components/tasks/hide-done-toggle"
import {
  TaskList,
  TaskListProvider,
  useTaskList,
} from "@/components/tasks/task-list"
import { useToday } from "@/hooks/use-today"
import { parseDateKey } from "@/lib/date-key"
import { splitHomeTasks } from "@/lib/task-lists"
import type { TaskRecord } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"

function TaskGroup({
  title,
  count,
  action,
  children,
}: {
  title: string
  count: number
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex h-7 items-center gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {count}
        </span>
        {action ? <div className="ml-auto">{action}</div> : null}
      </div>
      {children}
    </section>
  )
}

function TaskGroups() {
  const { tasks } = useTaskList()
  const today = useToday()

  // 서버는 사용자의 오늘을 모른다. 알기 전에는 나누지 않는다.
  if (!today) return <TaskColumnSkeleton />

  const groups = splitHomeTasks(tasks, parseDateKey(today))
  const toggle = (
    <HideDoneToggle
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
    <div className="flex min-w-0 flex-col gap-6">
      {hasOverdue ? (
        <TaskGroup
          title="지난 일"
          count={groups.overdue.length}
          action={toggle}
        >
          <TaskList
            tasks={groups.overdue}
            showProject
            showDate
            showLateDue
          />
        </TaskGroup>
      ) : null}

      <TaskGroup
        title="오늘"
        count={groups.today.length}
        action={hasOverdue ? null : toggle}
      >
        {groups.today.length > 0 ? (
          <TaskList tasks={groups.today} showProject />
        ) : (
          <p className="px-1 text-sm text-muted-foreground">
            오늘 할 일이 없습니다
          </p>
        )}
      </TaskGroup>

      <TaskGroup title="다음 할 일" count={groups.upcoming.length}>
        {groups.upcoming.length > 0 ? (
          <TaskList tasks={groups.upcoming} showProject showDate keepOrder />
        ) : (
          <p className="px-1 text-sm text-muted-foreground">
            앞으로 7일 안에 할 일이 없습니다
          </p>
        )}
      </TaskGroup>

      {groups.undated.length > 0 ? (
        <TaskGroup title="날짜 없음" count={groups.undated.length}>
          <TaskList tasks={groups.undated} showProject />
        </TaskGroup>
      ) : null}
    </div>
  )
}

export function HomeTasks({
  tasks,
  projects,
}: {
  tasks: TaskRecord[]
  projects: ProjectItem[]
}) {
  return (
    <TaskListProvider tasks={tasks} projects={projects}>
      <TaskGroups />
    </TaskListProvider>
  )
}
