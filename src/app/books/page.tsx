import Link from "next/link"
import { BookOpenIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default function BooksPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
      <Empty className="max-w-md border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookOpenIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Books 준비 중</EmptyTitle>
          <EmptyDescription>
            노트와 학습 자료, 참고 문서를 모아두는 Books 화면을 다음 단계에서 구성할 예정입니다.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
            홈으로 돌아가기
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
