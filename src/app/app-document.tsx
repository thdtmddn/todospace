import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import localFont from "next/font/local"
import { cn } from "cn"

import { ThemeProvider } from "@/components/theme-provider"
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

export const APP_METADATA: Metadata = {
  title: "TodoSpace",
  description:
    "쉬운 사용방법과 경험으로 체계적이고 구체적인 작업 관리를 할 수 있는 To-Do List",
}

/** PC와 모바일 루트 레이아웃이 함께 쓰는 <html> 껍데기. */
export function AppDocument({
  ui,
  bodyClassName,
  children,
}: {
  ui: "desktop" | "mobile"
  bodyClassName?: string
  children: React.ReactNode
}) {
  return (
    <html
      data-ui={ui}
      lang="ko"
      suppressHydrationWarning
      className={`${geistSans.variable} ${pretendard.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className={cn("h-full overflow-hidden", bodyClassName)}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
