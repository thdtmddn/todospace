"use client"

import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts"

import type { ProjectProgressSummary } from "@/types/project"
import { Card, CardContent } from "@/components/ui/card"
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
    <Card className="border border-border ring-0">
      <CardContent>
        <div className="flex items-center gap-4">
          <div
            className="shrink-0"
            role="img"
            aria-label={`${project.name} 진행도 ${project.progress}%`}
          >
            <ChartContainer
              config={chartConfig}
              initialDimension={{ width: 64, height: 64 }}
              className="aspect-square size-16 shrink-0"
            >
              <RadialBarChart
                data={chartData}
                startAngle={90}
                endAngle={-270}
                innerRadius="72%"
                outerRadius="100%"
                barSize={7}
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

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
              {project.progress}%
            </span>
            <span
              className="truncate text-sm font-medium text-muted-foreground"
              title={project.name}
            >
              {project.name}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
