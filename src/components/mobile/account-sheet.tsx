"use client"

import { useState, type ReactNode } from "react"
import { useTheme } from "next-themes"
import { cn } from "cn"
import { toast } from "sonner"
import {
  BellIcon,
  CheckIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  PlusIcon,
  SettingsIcon,
  SunIcon,
  UserIcon,
} from "lucide-react"

import { BottomSheet } from "@/components/mobile/bottom-sheet"
import { useMobileShell } from "@/components/mobile/mobile-shell"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { showDesktopView } from "@/lib/view-mode"
import { WORKSPACES, type Workspace } from "@/lib/workspaces"

const ROW_CLASS_NAME =
  "flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px] outline-none transition-colors focus-visible:bg-muted active:bg-muted motion-reduce:transition-none [&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground"

function Row({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" className={ROW_CLASS_NAME} onClick={onClick}>
      {children}
    </button>
  )
}

const THEMES = [
  { value: "light", label: "라이트", icon: SunIcon },
  { value: "dark", label: "다크", icon: MoonIcon },
]

function ThemeRow() {
  const { resolvedTheme, setTheme } = useTheme()
  const activeTheme = resolvedTheme ?? "dark"

  return (
    <div className="flex min-h-14 items-center gap-3 px-4 text-[15px]">
      <PaletteIcon
        className="size-5 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <span className="flex-1">테마</span>
      <div
        role="group"
        aria-label="테마"
        className="flex rounded-lg bg-muted p-0.5"
      >
        {THEMES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={activeTheme === value}
            onClick={() => {
              if (activeTheme === value) return
              setTheme(value)
              toast(`${label} 테마로 변경했습니다`)
            }}
            className={cn(
              "relative flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors after:absolute after:inset-x-0 after:-inset-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              activeTheme === value && "bg-background text-foreground shadow-sm"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function AccountSheet() {
  const { accountOpen, setAccountOpen } = useMobileShell()
  const [workspace, setWorkspace] = useState<Workspace>(WORKSPACES[0])

  /** PC 메뉴처럼 고르면 닫고 알린다. */
  const notify = (title: string, description: string) => {
    setAccountOpen(false)
    toast(title, { description })
  }

  return (
    <BottomSheet
      open={accountOpen}
      onOpenChange={setAccountOpen}
      title="계정"
      hideTitle
    >
      <div className="flex items-center gap-3 px-4 pt-1 pb-3">
        <Avatar size="lg">
          <AvatarFallback>TS</AvatarFallback>
        </Avatar>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-base font-semibold">s3xng_w0.o</p>
          <p className="truncate text-xs text-muted-foreground">TodoSpace</p>
        </div>
      </div>

      <section aria-label="워크스페이스" className="border-t py-1">
        <h3 className="px-4 py-1.5 text-xs text-muted-foreground">
          워크스페이스
        </h3>
        {WORKSPACES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === workspace.id}
            className={ROW_CLASS_NAME}
            onClick={() => {
              setWorkspace(item)
              setAccountOpen(false)
              toast.success("워크스페이스 전환", {
                description: `${item.name} 공간으로 전환했습니다.`,
              })
            }}
          >
            <Avatar size="sm">
              <AvatarFallback>{item.initials}</AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {item.plan}
            </span>
            {/* 고르지 않은 줄도 같은 자리를 비워 둔다. */}
            <CheckIcon
              className={cn(item.id !== workspace.id && "invisible")}
              aria-hidden="true"
            />
          </button>
        ))}
        <Row
          onClick={() =>
            notify("새 워크스페이스", "워크스페이스 생성 기능은 곧 연결됩니다.")
          }
        >
          <PlusIcon aria-hidden="true" />
          새 워크스페이스
        </Row>
      </section>

      <div className="border-t py-1">
        <Row
          onClick={() =>
            notify(
              "프로필",
              "프로필 설정은 Supabase 인증 연동 후 활성화됩니다."
            )
          }
        >
          <UserIcon aria-hidden="true" />
          프로필
        </Row>
        <Row onClick={() => notify("알림", "새로운 알림이 없습니다.")}>
          <BellIcon aria-hidden="true" />
          알림
        </Row>
        <ThemeRow />
        <Row
          onClick={() =>
            notify("설정", "워크스페이스 환경설정 화면을 준비 중입니다.")
          }
        >
          <SettingsIcon aria-hidden="true" />
          설정
        </Row>
        <Row onClick={showDesktopView}>
          <MonitorIcon aria-hidden="true" />
          PC 화면으로 보기
        </Row>
      </div>

      <div className="border-t py-1">
        <Row
          onClick={() =>
            notify("로그아웃", "현재 로컬 디자인 프리뷰 모드입니다.")
          }
        >
          <LogOutIcon aria-hidden="true" />
          로그아웃
        </Row>
      </div>
    </BottomSheet>
  )
}
