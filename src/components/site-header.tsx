"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { getBookById } from "@/types/books"

const PAGE_TITLES: Record<string, string> = {
  "/": "홈",
  "/calendar": "캘린더",
  "/books": "Books",
}

export function SiteHeader() {
  const pathname = usePathname()
  const bookMatch = pathname.startsWith("/books/")
    ? getBookById(pathname.slice("/books/".length))
    : undefined
  const currentTitle =
    PAGE_TITLES[pathname] ??
    (pathname.startsWith("/calendar")
      ? "캘린더"
      : pathname.startsWith("/books")
        ? "Books"
        : "홈")

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="my-auto h-4" />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbLink render={<Link href="/" />} className="truncate">
              TodoSpace
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {bookMatch ? (
            <>
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbLink
                  render={<Link href="/books" />}
                  className="truncate"
                >
                  Books
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">
                  {bookMatch.title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem>
              <BreadcrumbPage>{currentTitle}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}
