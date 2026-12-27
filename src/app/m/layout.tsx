import { Suspense } from "react"
import type { Viewport } from "next"

import { APP_METADATA, AppDocument } from "@/app/app-document"
import { MobileShellDialogsServer } from "@/components/mobile/mobile-shell-dialogs-server"
import { MobileShellProvider } from "@/components/mobile/mobile-shell"
import {
  MobileTabBar,
  MobileTabBarFallback,
} from "@/components/mobile/mobile-tab-bar"
import { Toaster } from "@/components/ui/sonner"

export const metadata = APP_METADATA

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  // 기본 테마가 어두운색이라 다크의 --background 하나만 쓴다.
  themeColor: "#0a0a0a",
}

/** 8rem = 탭바와 홈·프로젝트의 아래 입력칸 위. 키보드가 열리면 그만큼 올라간다. */
const TOAST_OFFSET = {
  bottom:
    "calc(100dvh - var(--app-height, 100dvh) + env(safe-area-inset-bottom) + 8rem)",
  left: 16,
  right: 16,
}

export default function MobileRootLayout({ children }: LayoutProps<"/m">) {
  return (
    <AppDocument ui="mobile" bodyClassName="overscroll-none">
      <MobileShellProvider>
        <div className="flex h-(--app-height,100dvh) flex-col overflow-hidden pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {children}
          </div>
          <Suspense fallback={<MobileTabBarFallback />}>
            <MobileTabBar />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <MobileShellDialogsServer />
        </Suspense>
      </MobileShellProvider>
      {/* 머리글과 달력 조작을 가리지 않게 아래에 띄운다. */}
      <Toaster
        position="bottom-center"
        offset={TOAST_OFFSET}
        mobileOffset={TOAST_OFFSET}
      />
    </AppDocument>
  )
}
