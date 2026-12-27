import Link from "next/link"
import { cn } from "cn"

import type { ProjectProgressSummary } from "@/types/project"

/** 얇은 진행 막대. 값은 옆의 글자로도 적으므로 장식이다. */
export function ProgressBar({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block h-1 overflow-hidden rounded-full bg-muted",
        className
      )}
    >
      <span
        className="block h-full rounded-full bg-primary"
        style={{ width: `${value}%` }}
      />
    </span>
  )
}

/** 홈 위쪽의 프로젝트 진행도 한 줄. 옆으로 넘긴다. */
export function ProjectChips({
  projects,
}: {
  projects: ProjectProgressSummary[]
}) {
  if (projects.length === 0) return null

  return (
    <nav
      aria-label="프로젝트 작업 진행도"
      className="flex gap-2 overflow-x-auto overscroll-x-contain border-b px-4 py-1.5 [scrollbar-width:none]"
    >
      {projects.map((project) => (
        <Link
          key={project.id}
          href={`/projects/${project.id}`}
          aria-label={`${project.name} 진행도 ${project.progress}%`}
          className="flex h-11 min-w-24 shrink-0 flex-col justify-center gap-1.5 rounded-lg border px-2.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-muted motion-reduce:transition-none"
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="max-w-36 truncate text-[13px] leading-4 font-medium">
              {project.name}
            </span>
            <span className="text-[11px] leading-4 text-muted-foreground tabular-nums">
              {project.progress}%
            </span>
          </span>
          <ProgressBar value={project.progress} />
        </Link>
      ))}
    </nav>
  )
}
