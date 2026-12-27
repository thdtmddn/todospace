import type { Metadata } from "next"

import { MobileHeader } from "@/components/mobile/mobile-header"
import { NotFoundView } from "@/components/not-found-view"

export const metadata: Metadata = { robots: { index: false } }

// (desktop)/[...missing]와 같은 이유로 notFound() 대신 바로 그린다.
export default function MissingPage() {
  return (
    <>
      <MobileHeader title="찾을 수 없는 페이지" />
      <NotFoundView />
    </>
  )
}
