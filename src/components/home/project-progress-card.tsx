"use client"

import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts"

import type { ProjectProgressSummary } from "@/types/project"
import { Badge } from "@/components/reui/badge"
import { ItemCard } from "@/components/item-card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"

const chartConfig = {
  progress: {
    label: "진행도",
    color: "var(--primary)",
  },
} satisfies ChartConfig

interface ProjectProgressCardProps {
  project: ProjectProgressSummary
}

export function ProjectProgressCard({ project }: ProjectProgressCardProps) {
  const chartData = [
    {
      name: project.name,
      progress: project.progress,
      fill: "var(--color-progress)",
    },
  ]

  return (
    <ItemCard
      href={`/projects/${project.id}`}
      title={project.name}
      meta={`완료 ${project.completedTasks} / ${project.totalTasks}`}
      leading={
        <div
          className="shrink-0"
          role="img"
          aria-label={`${project.name} 진행도 ${project.progress}%`}
        >
          <ChartContainer
            config={chartConfig}
            initialDimension={{ width: 36, height: 36 }}
            className="aspect-square size-9 shrink-0"
          >
            <RadialBarChart
              data={chartData}
              startAngle={90}
              endAngle={-270}
              innerRadius="72%"
              outerRadius="100%"
              barSize={5}
              margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            >
              <PolarAngleAxis
                type="number"
                domain={[0, 100]}
                angleAxisId={0}
                tick={false}
              />
              <RadialBar
                dataKey="progress"
                background={{ fill: "var(--muted)" }}
                cornerRadius={999}
                isAnimationActive={false}
              />
            </RadialBarChart>
          </ChartContainer>
        </div>
      }
      trailing={
        <Badge variant="outline" className="tabular-nums">
          {project.progress}%
        </Badge>
      }
    />
  )
}
