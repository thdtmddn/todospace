import { Skeleton } from "@/components/ui/skeleton"

/** 작업 목록 자리. 데이터를 읽는 동안과 '오늘'을 알기 전에 보인다. */
export function TaskColumnSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Skeleton className="h-7 w-24" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  )
}
