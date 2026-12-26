import { Suspense } from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import localFont from "next/font/local"

import { AppSidebarServer } from "@/components/app-sidebar-server"
import { SiteHeaderServer } from "@/components/site-header-server"
import { ThemeProvider } from "@/components/theme-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  fallback: [],
  adjustFontFallback: false,
})

const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "100 900",
  display: "swap",
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  fallback: [],
  adjustFontFallback: false,
})

export const metadata: Metadata = {
  title: "TodoSpace",
  description:
    "쉬운 사용방법과 경험으로 체계적이고 구체적인 작업 관리를 할 수 있는 To-Do List",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${geistSans.variable} ${pretendard.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-full overflow-hidden">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <TooltipProvider>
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
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
