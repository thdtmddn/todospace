"use client"

import { ErrorView, type ErrorViewProps } from "@/components/error-view"
import { MobileHeader } from "@/components/mobile/mobile-header"

export default function ErrorPage(props: ErrorViewProps) {
  return (
    <>
      <MobileHeader title="문제가 발생했습니다" />
      <ErrorView {...props} />
    </>
  )
}
