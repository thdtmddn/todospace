"use client"

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import {
  BellIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckIcon,
  FolderKanbanIcon,
  HomeIcon,
  LogOutIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PaletteIcon,
  PlusIcon,
  SettingsIcon,
  SmartphoneIcon,
  SunIcon,
  UserIcon,
} from "lucide-react"

import { createDraftCalendarTask } from "@/lib/calendar-tasks"
import { requestNewTask } from "@/lib/new-task-request"
import type { BookItem, BookSubjectTab } from "@/types/books"
import type { CalendarTaskData } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"
import { NewTaskDialog } from "@/components/new-task-dialog"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import {
  NewBookAction,
  NewProjectAction,
} from "@/components/sidebar-create-actions"
import { SearchTrigger } from "@/components/search/search-trigger"
import { TaskSearch } from "@/components/search/task-search"
import { SidebarItemMenu } from "@/components/sidebar-item-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { isDesktopViewForced, showDefaultView } from "@/lib/view-mode"

interface NavItem {
  id: string
  label: string
  href: string
  icon: ReactNode
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "home",
    label: "홈",
    href: "/",
    icon: <HomeIcon aria-hidden="true" />,
  },
  {
    id: "calendar",
    label: "캘린더",
    href: "/calendar",
    icon: <CalendarIcon aria-hidden="true" />,
  },
]

// 사이드바에서는 브라우저 기본 우클릭 메뉴를 막는다.
// 포털로 띄운 다이얼로그의 이벤트는 DOM 밖이므로 그대로 둔다(입력칸 붙여넣기).
function preventNativeContextMenu(event: MouseEvent<HTMLDivElement>) {
  if (event.currentTarget.contains(event.target as Node)) {
    event.preventDefault()
  }
}

const subscribeNothing = () => () => {}

/** macOS인지 여부. 서버와 hydration 중에는 false다. */
function useIsMac() {
  return useSyncExternalStore(
    subscribeNothing,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false
  )
}

// 모바일 사이드바(시트)를 뺀 다이얼로그가 화면에 떠 있는지 확인한다.
function isDialogOpen() {
  return Array.from(
    document.querySelectorAll(
      '[role="dialog"]:not([data-mobile="true"]), [role="alertdialog"]'
    )
  ).some((dialog) => dialog.checkVisibility())
}

function PrimaryNav() {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <SidebarGroupLabel>메뉴</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href)

            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  render={
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                    />
                  }
                  isActive={isActive}
                  tooltip={item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function BooksNav({
  books,
  bookTabs,
}: {
  books: readonly BookItem[]
  bookTabs: readonly BookSubjectTab[]
}) {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <div className="group/header relative">
        <SidebarGroupLabel
          render={<Link href="/books" />}
          // 접힌 상태의 투명한 제목이 위 메뉴의 클릭을 가로채지 않게 한다.
          className="transition-colors hover:text-sidebar-foreground group-data-[collapsible=icon]:pointer-events-none"
        >
          Books
        </SidebarGroupLabel>
        <NewBookAction bookTabs={bookTabs} />
      </div>
      <SidebarGroupContent>
        <SidebarMenu>
          {books.map((book) => {
            const href = `/books/${book.id}`
            const isActive = pathname === href

            return (
              <SidebarItemMenu
                key={book.id}
                kind="book"
                id={book.id}
                name={book.title}
              >
                <SidebarMenuButton
                  render={
                    <Link
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                    />
                  }
                  isActive={isActive}
                  tooltip={book.title}
                >
                  <BookOpenIcon aria-hidden="true" />
                  <span className="truncate">{book.title}</span>
                </SidebarMenuButton>
              </SidebarItemMenu>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function ProjectsNav({ projects }: { projects: readonly ProjectItem[] }) {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <div className="group/header relative">
        <SidebarGroupLabel
          render={<Link href="/projects" />}
          // 접힌 상태의 투명한 제목이 위 메뉴의 클릭을 가로채지 않게 한다.
          className="transition-colors hover:text-sidebar-foreground group-data-[collapsible=icon]:pointer-events-none"
        >
          Projects
        </SidebarGroupLabel>
        <NewProjectAction />
      </div>
      <SidebarGroupContent>
        <SidebarMenu>
          {projects.map((project) => {
            const href = `/projects/${project.id}`
            const isActive = pathname === href

            return (
              <SidebarItemMenu
                key={project.id}
                kind="project"
                id={project.id}
                name={project.name}
              >
                <SidebarMenuButton
                  render={
                    <Link
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                    />
                  }
                  isActive={isActive}
                  tooltip={project.name}
                >
                  <FolderKanbanIcon aria-hidden="true" />
                  <span className="truncate">{project.name}</span>
                </SidebarMenuButton>
              </SidebarItemMenu>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function AccountMenu() {
  const { resolvedTheme, setTheme } = useTheme()
  const activeTheme = resolvedTheme ?? "dark"
  // 'PC 화면으로 보기'를 고른 휴대폰에서만 돌아갈 항목을 보여준다.
  const desktopForced = useSyncExternalStore(
    subscribeNothing,
    isDesktopViewForced,
    () => false
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                type="button"
                size="lg"
                className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
              />
            }
          >
            <Avatar>
              <AvatarFallback>TS</AvatarFallback>
            </Avatar>
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-medium">s3xng_w0.o</span>
              <span className="text-sidebar-foreground/70 truncate text-xs">
                TodoSpace
              </span>
            </span>
            <MoreHorizontalIcon
              className="ml-auto opacity-60"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="right"
            align="end"
            className="w-auto min-w-48"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>s3xng_w0.o</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() =>
                  toast("프로필", {
                    description: "프로필 설정은 Supabase 인증 연동 후 활성화됩니다.",
                  })
                }
              >
                <UserIcon aria-hidden="true" />
                프로필
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  toast("알림", {
                    description: "새로운 알림이 없습니다.",
                  })
                }
              >
                <BellIcon aria-hidden="true" />
                알림
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <PaletteIcon aria-hidden="true" />
                  테마
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="min-w-36">
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onClick={() => {
                        setTheme("light")
                        toast("라이트 테마로 변경했습니다")
                      }}
                    >
                      <SunIcon aria-hidden="true" />
                      라이트
                      {activeTheme === "light" ? (
                        <CheckIcon className="ml-auto" aria-hidden="true" />
                      ) : null}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setTheme("dark")
                        toast("다크 테마로 변경했습니다")
                      }}
                    >
                      <MoonIcon aria-hidden="true" />
                      다크
                      {activeTheme === "dark" ? (
                        <CheckIcon className="ml-auto" aria-hidden="true" />
                      ) : null}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem
                onClick={() =>
                  toast("설정", {
                    description: "워크스페이스 환경설정 화면을 준비 중입니다.",
                  })
                }
              >
                <SettingsIcon aria-hidden="true" />
                설정
              </DropdownMenuItem>
              {desktopForced ? (
                <DropdownMenuItem onClick={showDefaultView}>
                  <SmartphoneIcon aria-hidden="true" />
                  모바일 화면으로 보기
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() =>
                  toast("로그아웃", {
                    description: "현재 로컬 디자인 프리뷰 모드입니다.",
                  })
                }
              >
                <LogOutIcon aria-hidden="true" />
                로그아웃
                <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

interface AppSidebarProps {
  initialBooks?: readonly BookItem[]
  initialBookTabs?: readonly BookSubjectTab[]
  initialProjects?: readonly ProjectItem[]
}

export function AppSidebar({
  initialBooks = [],
  initialBookTabs = [],
  initialProjects = [],
}: AppSidebarProps) {
  const [newTaskDraft, setNewTaskDraft] =
    useState<CalendarEvent<CalendarTaskData> | null>(null)
  const pathname = usePathname()
  const { isMobile, state, setOpenMobile } = useSidebar()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchOrigin, setSearchOrigin] = useState<DOMRect | null>(null)
  const searchTriggerRef = useRef<HTMLDivElement>(null)
  const isMac = useIsMac()

  const openSearch = () => {
    // 닫힌 모바일 사이드바에서는 입력창이 없어 null이다.
    setSearchOrigin(searchTriggerRef.current?.getBoundingClientRect() ?? null)
    setOpenMobile(false)
    setSearchOpen(true)
  }

  const handleNewTask = () => {
    setOpenMobile(false)
    // 캘린더에서는 선택한 날짜로 만들도록 캘린더가 직접 팝업을 연다.
    if (pathname === "/calendar") {
      requestNewTask()
      return
    }
    // 프로젝트 화면에서 만들면 그 프로젝트에 넣는다.
    const currentProject = initialProjects.find(
      (project) => pathname === `/projects/${project.id}`
    )
    setNewTaskDraft(createDraftCalendarTask(new Date(), currentProject))
  }

  // Alt+N은 '새 작업' 버튼과 같다. 한글 자판에서도 되도록 물리 키로 확인한다.
  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    // Ctrl+K(macOS는 Cmd+K)는 검색을 열고 닫는다.
    const searchModifier = isMac ? event.metaKey : event.ctrlKey
    const otherModifier = isMac ? event.ctrlKey : event.metaKey
    if (event.code === "KeyK" && searchModifier) {
      if (otherModifier || event.altKey || event.shiftKey) return
      event.preventDefault()
      if (event.repeat) return
      if (searchOpen) setSearchOpen(false)
      else if (!isDialogOpen()) openSearch()
      return
    }

    if (event.code !== "KeyN" || !event.altKey) return
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.repeat || isDialogOpen()) return
    event.preventDefault()
    handleNewTask()
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleShortcut(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])

  return (
    <>
      <Sidebar
        variant="inset"
        collapsible="icon"
        onContextMenu={preventNativeContextMenu}
      >
        <SidebarHeader>
          <SearchTrigger
            ref={searchTriggerRef}
            shortcut={isMac ? "⌘K" : "Ctrl+K"}
            onOpen={openSearch}
          />
        </SidebarHeader>

        <SidebarContent
          role="navigation"
          aria-label="주요 메뉴"
          // 모바일에서는 링크를 따라가면 사이드바를 닫는다.
          onClick={(event) => {
            if ((event.target as Element).closest("a[href]")) {
              setOpenMobile(false)
            }
          }}
        >
          <PrimaryNav />
          <BooksNav books={initialBooks} bookTabs={initialBookTabs} />
          <ProjectsNav projects={initialProjects} />
        </SidebarContent>

        <SidebarFooter>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  aria-label="새 작업"
                  aria-keyshortcuts="Alt+N"
                  className="w-full group-data-[collapsible=icon]:size-8"
                  onClick={handleNewTask}
                />
              }
            >
              <PlusIcon
                className="hidden group-data-[collapsible=icon]:block"
                aria-hidden="true"
              />
              <span className="group-data-[collapsible=icon]:hidden">
                새 작업
              </span>
            </TooltipTrigger>
            <TooltipContent
              side={state === "collapsed" && !isMobile ? "right" : "top"}
            >
              새 작업 (Alt+N)
            </TooltipContent>
          </Tooltip>
          <SidebarSeparator className="mx-0" />
          <AccountMenu />
        </SidebarFooter>
      </Sidebar>

      {/* 모바일에서 사이드바가 닫혀도 남아 있도록 밖에 둔다. */}
      <NewTaskDialog
        draft={newTaskDraft}
        projects={[...initialProjects]}
        onClose={() => setNewTaskDraft(null)}
      />
      <TaskSearch
        open={searchOpen}
        origin={searchOrigin}
        onOpenChange={setSearchOpen}
      />
    </>
  )
}
