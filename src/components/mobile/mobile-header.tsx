"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { cn } from "cn"
import { ChevronLeftIcon, CircleUserRoundIcon, SearchIcon } from "lucide-react"

import { useMobileShell } from "@/components/mobile/mobile-shell"
import { Button } from "@/components/ui/button"

export function MobileHeader({
  title,
  backHref,
  actions,
  showGlobalActions = true,
}: {
  title: ReactNode
  backHref?: string
  actions?: ReactNode
  showGlobalActions?: boolean
}) {
  const { setSearchOpen, setAccountOpen } = useMobileShell()

  return (
    <header className="shrink-0 border-b bg-background pt-[env(safe-area-inset-top)]">
      <div className={cn("flex h-12 items-center pr-1", backHref ? "pl-1" : "pl-4")}>
        {backHref && (
          <Button
            variant="ghost"
            className="size-11"
            aria-label="뒤로"
            nativeButton={false}
            render={<Link href={backHref} />}
          >
            <ChevronLeftIcon className="size-6" aria-hidden="true" />
          </Button>
        )}
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">
          {title}
        </h1>
        {actions}
        {showGlobalActions && (
          <>
            <Button
              type="button"
              variant="ghost"
              className="size-11"
              aria-label="검색"
              onClick={() => setSearchOpen(true)}
            >
              <SearchIcon className="size-5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="size-11"
              aria-label="계정"
              onClick={() => setAccountOpen(true)}
            >
              <CircleUserRoundIcon className="size-5" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </header>
  )
}
