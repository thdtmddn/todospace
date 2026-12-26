"use client"

import {
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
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
  SettingsIcon,
  SunIcon,
  UserIcon,
} from "lucide-react"

import { createBook, isMissingBooksSchemaError } from "@/lib/books"
import { createDraftCalendarTask } from "@/lib/calendar-tasks"
import { requestNewTask } from "@/lib/new-task-request"
import { createProject } from "@/lib/projects"
import { createClient } from "@/lib/supabase/client"
import type { BookItem, BookSubjectTab } from "@/types/books"
import type { CalendarTaskData } from "@/types/calendar"
import type { ProjectItem } from "@/types/project"
import { NewTaskDialog } from "@/components/new-task-dialog"
import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types"
import { SidebarItemMenu } from "@/components/sidebar-item-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
} from "@/components/ui/sidebar"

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

function BooksNav({ books }: { books: readonly BookItem[] }) {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <SidebarGroupLabel
        render={<Link href="/books" />}
        className="transition-colors hover:text-sidebar-foreground"
      >
        Books
      </SidebarGroupLabel>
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
      <SidebarGroupLabel
        render={<Link href="/projects" />}
        className="transition-colors hover:text-sidebar-foreground"
      >
        Projects
      </SidebarGroupLabel>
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

const NO_BOOK_TAB_VALUE = "__none__"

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
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  const [newProjectName, setNewProjectName] = useState("")
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [newBookOpen, setNewBookOpen] = useState(false)
  const [newBookTitle, setNewBookTitle] = useState("")
  const [newBookTabId, setNewBookTabId] = useState<string>(
    initialBookTabs[0]?.id ?? NO_BOOK_TAB_VALUE
  )
  const [isCreatingBook, setIsCreatingBook] = useState(false)
  const [newTaskDraft, setNewTaskDraft] =
    useState<CalendarEvent<CalendarTaskData> | null>(null)
  const router = useRouter()
  const pathname = usePathname()

  const selectedBookTab = initialBookTabs.find(
    (tab) => tab.id === newBookTabId
  )

  const handleOpenNewBook = () => {
    setNewBookTabId(initialBookTabs[0]?.id ?? NO_BOOK_TAB_VALUE)
    setNewBookOpen(true)
  }

  const handleNewTask = () => {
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

  const handleCreateBook = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = newBookTitle.trim()
    if (!trimmed || isCreatingBook) return

    setIsCreatingBook(true)
    try {
      const targetTabId =
        newBookTabId === NO_BOOK_TAB_VALUE ? null : newBookTabId
      const created = await createBook(createClient(), {
        title: trimmed,
        tabId: targetTabId,
      })
      toast.success("새 Book을 만들었습니다", {
        description: created.tabName
          ? `${created.title} · ${created.tabName}`
          : created.title,
      })
      setNewBookTitle("")
      setNewBookOpen(false)
      router.refresh()
      router.push(`/books/${created.id}`)
    } catch (error) {
      if (isMissingBooksSchemaError(error)) {
        toast.error("Books DB 테이블이 아직 생성되지 않았습니다", {
          description:
            "supabase/migrations/20261226160000_create_book_tabs_and_books.sql을 실행해 주세요.",
        })
      } else {
        toast.error("Book 생성에 실패했습니다")
      }
    } finally {
      setIsCreatingBook(false)
    }
  }

  const handleCreateProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = newProjectName.trim()
    if (!trimmed || isCreatingProject) return

    setIsCreatingProject(true)
    try {
      await createProject(createClient(), { name: trimmed })
      toast.success("새 프로젝트를 만들었습니다", {
        description: trimmed,
      })
      setNewProjectName("")
      setNewProjectOpen(false)
      router.refresh()
    } catch {
      toast.error("프로젝트 생성에 실패했습니다")
    } finally {
      setIsCreatingProject(false)
    }
  }

  return (
    <Sidebar
      variant="inset"
      collapsible="icon"
      onContextMenu={preventNativeContextMenu}
    >
      <SidebarHeader>
        <WorkspaceSwitcher workspace={workspace} onSelect={setWorkspace} />
      </SidebarHeader>

      <SidebarContent role="navigation" aria-label="주요 메뉴">
        <PrimaryNav />
        <BooksNav books={initialBooks} />
        <ProjectsNav projects={initialProjects} />
      </SidebarContent>

      <SidebarFooter>
        <ButtonGroup
          aria-label="빠른 생성"
          className="w-full group-data-[collapsible=icon]:hidden"
        >
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="min-w-0 flex-1"
            onClick={handleNewTask}
          >
            새 작업
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="min-w-0 flex-1"
            onClick={handleOpenNewBook}
          >
            새 Book
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="min-w-0 flex-1"
            onClick={() => setNewProjectOpen(true)}
          >
            새 Project
          </Button>
        </ButtonGroup>
        <SidebarSeparator className="mx-0" />
        <AccountMenu />
      </SidebarFooter>

      <Dialog
        open={newBookOpen}
        onOpenChange={(open) => {
          setNewBookOpen(open)
          if (!open) {
            setNewBookTitle("")
          }
        }}
      >
        <DialogContent
          overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
          className="sm:max-w-sm"
        >
          <form onSubmit={handleCreateBook} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>새 Book</DialogTitle>
              <DialogDescription>
                책 제목과 소속될 Books 탭을 선택해 주세요.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-book-title">책 제목</Label>
              <Input
                id="new-book-title"
                value={newBookTitle}
                onChange={(event) => setNewBookTitle(event.target.value)}
                placeholder="예: 개념완성 통합과학2"
                autoFocus
                disabled={isCreatingBook}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>소속 탭</Label>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isCreatingBook}
                      className="w-full justify-between"
                    />
                  }
                >
                  <span className="truncate">
                    {selectedBookTab?.name ?? "선택 안 함"}
                  </span>
                  <ChevronsUpDownIcon
                    className="opacity-60"
                    aria-hidden="true"
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="bottom"
                  align="start"
                  className="w-auto min-w-52"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Books 탭</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={newBookTabId}
                      onValueChange={setNewBookTabId}
                    >
                      <DropdownMenuRadioItem value={NO_BOOK_TAB_VALUE}>
                        선택 안 함
                      </DropdownMenuRadioItem>
                      {initialBookTabs.map((tab) => (
                        <DropdownMenuRadioItem key={tab.id} value={tab.id}>
                          {tab.name}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewBookOpen(false)}
                disabled={isCreatingBook}
              >
                취소
              </Button>
              <Button
                type="submit"
                disabled={!newBookTitle.trim() || isCreatingBook}
              >
                생성
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={newProjectOpen}
        onOpenChange={(open) => {
          setNewProjectOpen(open)
          if (!open) {
            setNewProjectName("")
          }
        }}
      >
        <DialogContent
          overlayClassName="bg-black/50 backdrop-blur-none supports-backdrop-filter:backdrop-blur-none"
          className="sm:max-w-sm"
        >
          <form onSubmit={handleCreateProject} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>새 프로젝트</DialogTitle>
              <DialogDescription>
                할 일을 분류할 프로젝트 이름을 입력해 주세요.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-project-name">프로젝트 이름</Label>
              <Input
                id="new-project-name"
                value={newProjectName}
                onChange={(event) => setNewProjectName(event.target.value)}
                placeholder="예: 중간고사 대비, 웹 디자인"
                autoFocus
                disabled={isCreatingProject}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewProjectOpen(false)}
                disabled={isCreatingProject}
              >
                취소
              </Button>
              <Button
                type="submit"
                disabled={!newProjectName.trim() || isCreatingProject}
              >
                생성
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <NewTaskDialog
        draft={newTaskDraft}
        projects={[...initialProjects]}
        onClose={() => setNewTaskDraft(null)}
      />
    </Sidebar>
  )
}
