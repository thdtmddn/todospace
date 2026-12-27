import type { Ref } from "react"
import { SearchIcon } from "lucide-react"

import { InputGroup, InputGroupAddon } from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const KEY_SHORTCUTS = "Control+K Meta+K"

interface SearchTriggerProps {
  ref?: Ref<HTMLDivElement>
  /** 화면에 보일 단축키. 예: Ctrl+K */
  shortcut: string
  onOpen: () => void
}

/** 입력창처럼 보이지만 누르면 검색창을 연다. 접힌 사이드바에서는 아이콘이 된다. */
export function SearchTrigger({ ref, shortcut, onOpen }: SearchTriggerProps) {
  return (
    <div ref={ref}>
      <InputGroup className="h-9 hover:bg-sidebar-accent group-data-[collapsible=icon]:hidden dark:hover:bg-input/50">
        <button
          type="button"
          data-slot="input-group-control"
          aria-label="검색"
          aria-haspopup="dialog"
          aria-keyshortcuts={KEY_SHORTCUTS}
          onClick={onOpen}
          className="h-full min-w-0 flex-1 cursor-text truncate pl-2.5 text-left text-sm text-muted-foreground outline-none after:absolute after:inset-0"
        >
          검색어를 입력하세요.
        </button>
        <InputGroupAddon align="inline-end" className="pointer-events-none">
          <Kbd>{shortcut}</Kbd>
        </InputGroupAddon>
      </InputGroup>

      <SidebarMenu className="hidden group-data-[collapsible=icon]:flex">
        <SidebarMenuItem>
          <SidebarMenuButton
            type="button"
            aria-label="검색"
            aria-haspopup="dialog"
            aria-keyshortcuts={KEY_SHORTCUTS}
            tooltip={`검색 (${shortcut})`}
            onClick={onOpen}
          >
            <SearchIcon aria-hidden="true" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </div>
  )
}
