import type { Metadata } from "next"

import { NotFoundView } from "@/components/not-found-view"

export const metadata: Metadata = { robots: { index: false } }

// 루트 레이아웃이 둘이라 없는 주소도 직접 받는다. 여기서 notFound()를 던지면 화면 틀까지
// 서버에서 그려지지 않아 빈 화면이 되므로, 404 상태를 포기하고 바로 그린다.
export default function MissingPage() {
  return <NotFoundView />
}
