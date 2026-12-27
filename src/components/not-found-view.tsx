import Link from "next/link"
import { SearchXIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function NotFoundView() {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-background p-6">
      <Empty className="max-w-md border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>페이지를 찾을 수 없습니다</EmptyTitle>
          <EmptyDescription>
            주소가 잘못되었거나 삭제된 항목입니다.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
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
