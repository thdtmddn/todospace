import { Suspense } from "react"

import { APP_METADATA, AppDocument } from "@/app/app-document"
import { AppSidebarServer } from "@/components/app-sidebar-server"
import { CalendarPanelServer } from "@/components/calendar/calendar-panel-server"
import { DesktopViewport } from "@/components/desktop-viewport"
import { SiteHeaderServer } from "@/components/site-header-server"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"

export const metadata = APP_METADATA

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <AppDocument ui="desktop">
      <DesktopViewport />
      <SidebarProvider className="h-svh min-h-0 overflow-hidden">
        <Suspense
          fallback={
            <aside
              aria-hidden="true"
              className="bg-sidebar hidden h-svh w-64 shrink-0 flex-col gap-4 p-3 md:flex"
            >
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
            </aside>
          }
        >
          <AppSidebarServer />
        </Suspense>
        <SidebarInset className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <Suspense
            fallback={
              <header
                aria-hidden="true"
                className="flex h-12 shrink-0 items-center gap-2 border-b px-4"
              >
                <Skeleton className="h-5 w-36" />
              </header>
            }
          >
            <SiteHeaderServer />
          </Suspense>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
      <Suspense fallback={null}>
        <CalendarPanelServer />
      </Suspense>
      <Toaster />
    </AppDocument>
  )
}
