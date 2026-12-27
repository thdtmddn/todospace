"use client"

import Link from "next/link"
import { cn } from "cn"
import {
  BookOpenIcon,
  CalendarDaysIcon,
  FolderKanbanIcon,
  HouseIcon,
  PlusIcon,
  type LucideIcon,
} from "lucide-react"

import { useMobileShell } from "@/components/mobile/mobile-shell"
import { useAppPathname } from "@/hooks/use-app-pathname"
import { requestNewTask } from "@/lib/new-task-request"

interface Tab {
  href: string
  label: string
  icon: LucideIcon
}

const LEFT_TABS: Tab[] = [
  { href: "/", label: "홈", icon: HouseIcon },
  { href: "/calendar", label: "캘린더", icon: CalendarDaysIcon },
]

const RIGHT_TABS: Tab[] = [
  { href: "/projects", label: "프로젝트", icon: FolderKanbanIcon },
  { href: "/books", label: "Books", icon: BookOpenIcon },
]

function TabLink({ tab, pathname }: { tab: Tab; pathname: string | null }) {
  const active =
    pathname === tab.href ||
    (tab.href !== "/" && pathname?.startsWith(`${tab.href}/`) === true)
  const Icon = tab.icon

  return (
    <Link
      href={tab.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors motion-reduce:transition-none",
        active ? "text-foreground" : "text-muted-foreground"
      )}
    >
      <Icon className="size-[22px]" aria-hidden="true" />
      {tab.label}
    </Link>
  )
}

function TabBar({
  pathname,
  onAdd,
}: {
  pathname: string | null
  onAdd?: () => void
}) {
  return (
    <nav
      aria-label="주요 메뉴"
      className="grid shrink-0 grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] select-none in-data-[keyboard=open]:hidden"
    >
      {LEFT_TABS.map((tab) => (
        <TabLink key={tab.href} tab={tab} pathname={pathname} />
      ))}
      <button
        type="button"
        aria-label="새 작업"
        onClick={onAdd}
        className="flex h-14 items-center justify-center"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <PlusIcon className="size-[22px]" aria-hidden="true" />
        </span>
      </button>
      {RIGHT_TABS.map((tab) => (
        <TabLink key={tab.href} tab={tab} pathname={pathname} />
      ))}
    </nav>
  )
}

export function MobileTabBar() {
  const pathname = useAppPathname()
  const { setNewTaskOpen } = useMobileShell()

  return (
    <TabBar
      pathname={pathname}
      onAdd={() => {
        // 캘린더는 선택한 날짜를 알고 있으므로 거기에 맡긴다.
        if (pathname === "/calendar") requestNewTask()
        else setNewTaskOpen(true)
      }}
    />
  )
}

/** 주소를 알기 전(Suspense)에 같은 자리를 차지한다. */
export function MobileTabBarFallback() {
  return <TabBar pathname={null} />
}
