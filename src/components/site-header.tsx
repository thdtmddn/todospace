"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import type { BookItem } from "@/types/books"
import type { ProjectItem } from "@/types/project"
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

const PAGE_TITLES: Record<string, string> = {
  "/": "홈",
  "/calendar": "캘린더",
  "/books": "Books",
}

interface SiteHeaderProps {
  books?: readonly BookItem[]
  projects?: readonly ProjectItem[]
}

export function SiteHeader({ books = [], projects = [] }: SiteHeaderProps) {
  const pathname = usePathname()
  const bookId = pathname.startsWith("/books/")
    ? pathname.slice("/books/".length)
    : null
  const projectId = pathname.startsWith("/projects/")
    ? pathname.slice("/projects/".length)
    : null
  const bookMatch = bookId ? books.find((book) => book.id === bookId) : null
  const projectMatch = projectId
    ? projects.find((project) => project.id === projectId)
    : null

  const currentTitle =
    PAGE_TITLES[pathname] ??
    (pathname.startsWith("/calendar")
      ? "캘린더"
      : pathname.startsWith("/books")
        ? "Books"
        : pathname.startsWith("/projects")
          ? "Projects"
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
          ) : projectMatch ? (
            <>
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbLink
                  render={<Link href="/projects" />}
                  className="truncate"
                >
                  Projects
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">
                  {projectMatch.name}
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
