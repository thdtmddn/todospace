import type { ProjectProgressSummary } from "@/types/project"

const INITIAL_PROJECTS: ProjectProgressSummary[] = [
  {
    id: "todospace-web",
    name: "TodoSpace 웹 디자인",
    progress: 72,
    completedTasks: 13,
    totalTasks: 18,
  },
  {
    id: "english-exam",
    name: "영어 시험 문제 출제",
    progress: 85,
    completedTasks: 17,
    totalTasks: 20,
  },
  {
    id: "optimal-study-todo",
    name: "공부 최적 To-do List",
    progress: 64,
    completedTasks: 9,
    totalTasks: 14,
  },
  {
    id: "youth-data-b2b",
    name: "청소년 데이터 중계/수집 (B2B)",
    progress: 40,
    completedTasks: 6,
    totalTasks: 15,
  },
  {
    id: "youth-soccer",
    name: "Youth Soccer Popularization",
    progress: 55,
    completedTasks: 11,
    totalTasks: 20,
  },
  {
    id: "roblox-gotospace",
    name: "roblox-gotospace",
    progress: 33,
    completedTasks: 4,
    totalTasks: 12,
  },
  {
    id: "fireside-docs",
    name: "Fireside 1% 문서화",
    progress: 92,
    completedTasks: 11,
    totalTasks: 12,
  },
  {
    id: "midterm-materials",
    name: "내신대비 자료 정리",
    progress: 48,
    completedTasks: 12,
    totalTasks: 25,
  },
  {
    id: "lecture-prep",
    name: "학생부특강 발표 준비",
    progress: 100,
    completedTasks: 8,
    totalTasks: 8,
  },
  {
    id: "simrye-archive",
    name: "심례 총정리 아카이브",
    progress: 28,
    completedTasks: 5,
    totalTasks: 18,
  },
  {
    id: "prisoner-dilemma-booth",
    name: "죄수의 딜레마 체험 부스",
    progress: 60,
    completedTasks: 9,
    totalTasks: 15,
  },
  {
    id: "vault-heist-app",
    name: "금고 털이 작전 부스 앱",
    progress: 18,
    completedTasks: 2,
    totalTasks: 11,
  },
]

export function getProjectSummaries(): ProjectProgressSummary[] {
  return INITIAL_PROJECTS
}
