import { MobileHeader } from "@/components/mobile/mobile-header"
import { NotFoundView } from "@/components/not-found-view"

export default function NotFound() {
  return (
    <>
      <MobileHeader title="찾을 수 없는 페이지" />
      <NotFoundView />
    </>
  )
}
