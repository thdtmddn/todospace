"use client"

import { useEffect } from "react"
import Link from "next/link"
import { TriangleAlertIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export interface ErrorViewProps {
  error: unknown
  retry: () => void
}

export function ErrorView({ error, retry }: ErrorViewProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-background p-6">
      <Empty className="max-w-md border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <TriangleAlertIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>문제가 발생했습니다</EmptyTitle>
          <EmptyDescription>
            화면을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center">
          <Button
            type="button"
            className="mobile:h-11 mobile:px-4"
            onClick={() => retry()}
          >
            다시 시도
          </Button>
          <Button
            variant="outline"
            className="mobile:h-11 mobile:px-4"
            nativeButton={false}
            render={<Link href="/" />}
          >
            홈으로
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
