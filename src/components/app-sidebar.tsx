"use client"

import {
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { cn } from "cn"
import { toast } from "sonner"
import {
  BellIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  FolderKanbanIcon,
  HomeIcon,
  LogOutIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PaletteIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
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

interface Workspace {
  id: string
  name: string
  plan: string
  initials: string
}

interface NavItem {
  id: string
  label: string
  href: string
  icon: ReactNode
}

const WORKSPACES: Workspace[] = [
  {
    id: "workspace-ai",
    name: "Workspace w/AI",
    plan: "Personal",
    initials: "WA",
  },
  {
    id: "school",
    name: "학교활동",
    plan: "Personal",
    initials: "SC",
  },
  {
    id: "personal",
    name: "TodoSpace 개인",
    plan: "Free",
    initials: "TS",
  },
]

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

function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-sidebar-primary text-sidebar-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-md",
        className
      )}
    >
      <svg
        viewBox="25.5002 25.1352 50 50"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-3"
      >
        <circle cx="70.634" cy="29.8334" r="4.69799" fill="currentColor" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M25.668 57.0144V29.8332C25.668 27.2386 27.7713 25.1352 30.366 25.1352C32.9606 25.1352 35.0639 27.2386 35.0639 29.8332V57.0144C35.0639 61.833 38.9702 65.7392 43.7888 65.7392H57.2116C62.0302 65.7392 65.9364 61.833 65.9364 57.0144V43.7258C65.9364 41.1312 68.0398 39.0278 70.6344 39.0278C73.229 39.0278 75.3324 41.1312 75.3324 43.7258V57.0144C75.3324 67.0222 67.2194 75.1352 57.2116 75.1352H43.7888C33.7809 75.1352 25.668 67.0222 25.668 57.0144Z"
          fill="currentColor"
        />
      </svg>
    </span>
  )
}

function WorkspaceSwitcher({
  workspace,
  onSelect,
}: {
  workspace: Workspace
  onSelect: (workspace: Workspace) => void
}) {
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
            <BrandMark className="size-8 rounded-lg [&>svg]:size-4" />
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-medium">
                {workspace.name}
              </span>
              <span className="text-sidebar-foreground/70 truncate text-xs">
                {workspace.plan}
              </span>
            </span>
            <ChevronsUpDownIcon
              className="ml-auto opacity-60"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="bottom"
            align="start"
            className="w-auto min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>워크스페이스</DropdownMenuLabel>
              {WORKSPACES.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onClick={() => {
                    onSelect(item)
                    toast.success("워크스페이스 전환", {
                      description: `${item.name} 공간으로 전환했습니다.`,
                    })
                  }}
                >
                  <Avatar size="sm">
                    <AvatarFallback>{item.initials}</AvatarFallback>
                  </Avatar>
                  <span className="truncate">{item.name}</span>
                  {item.id === workspace.id ? (
                    <CheckIcon
                      className="ml-auto size-3.5"
                      aria-hidden="true"
                    />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() =>
                  toast("새 워크스페이스", {
                    description: "워크스페이스 생성 기능은 곧 연결됩니다.",
                  })
                }
              >
                <PlusIcon aria-hidden="true" />
                새 워크스페이스
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function PrimaryNav({ onSearch }: { onSearch: () => void }) {
  const pathname = usePathname()
  const searchShortcut = useIsMac() ? "⌘K" : "Ctrl+K"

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
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              aria-keyshortcuts="Control+K Meta+K"
              tooltip={`검색 (${searchShortcut})`}
              onClick={onSearch}
            >
              <SearchIcon aria-hidden="true" />
              <span>검색</span>
              <span
                aria-hidden="true"
                className="text-sidebar-foreground/50 ml-auto text-xs group-data-[collapsible=icon]:hidden"
              >
                {searchShortcut}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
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
  const [workspace, setWorkspace] = useState<Workspace>(WORKSPACES[0])
  const [newTaskDraft, setNewTaskDraft] =
    useState<CalendarEvent<CalendarTaskData> | null>(null)
  const pathname = usePathname()
  const { isMobile, state, setOpenMobile } = useSidebar()
  const [searchOpen, setSearchOpen] = useState(false)
  const isMac = useIsMac()

  const openSearch = () => {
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
          <WorkspaceSwitcher workspace={workspace} onSelect={setWorkspace} />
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
          <PrimaryNav onSearch={openSearch} />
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
      <TaskSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  )
}
