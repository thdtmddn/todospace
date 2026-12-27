"use client"

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

/** 화면 높이가 이보다 많이 줄면 화면 키보드가 열린 것으로 본다. */
const KEYBOARD_MIN_HEIGHT = 120

interface MobileShellValue {
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void
  accountOpen: boolean
  setAccountOpen: (open: boolean) => void
  newTaskOpen: boolean
  setNewTaskOpen: (open: boolean) => void
}

const MobileShellContext = createContext<MobileShellValue | null>(null)

function useKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const root = document.documentElement
    // 안드로이드는 키보드가 열리면 innerHeight도 함께 줄어서, 닫혀 있을 때의 높이를 기억한다.
    let width = window.innerWidth
    let fullHeight = window.innerHeight

    const reset = () => {
      root.style.removeProperty("--app-height")
      delete root.dataset.keyboard
    }

    const update = () => {
      if (window.innerWidth !== width) {
        width = window.innerWidth
        fullHeight = window.innerHeight
      }
      fullHeight = Math.max(fullHeight, window.innerHeight)
      // 손가락 확대 중에는 높이가 줄어드는 것이 키보드 때문이 아니다.
      const height = viewport.height * viewport.scale
      const typing = document.activeElement?.matches(
        "input, textarea, [contenteditable='true']"
      )
      const open =
        window.innerHeight - height > KEYBOARD_MIN_HEIGHT ||
        (typing === true && fullHeight - height > KEYBOARD_MIN_HEIGHT)

      if (!open) {
        reset()
        return
      }
      root.style.setProperty("--app-height", `${viewport.height}px`)
      root.dataset.keyboard = "open"
      window.scrollTo(0, 0)
    }

    update()
    viewport.addEventListener("resize", update)
    viewport.addEventListener("scroll", update)
    return () => {
      viewport.removeEventListener("resize", update)
      viewport.removeEventListener("scroll", update)
      reset()
    }
  }, [])
}

export function MobileShellProvider({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [newTaskOpen, setNewTaskOpen] = useState(false)
  useKeyboardViewport()

  const value = useMemo(
    () => ({
      searchOpen,
      setSearchOpen,
      accountOpen,
      setAccountOpen,
      newTaskOpen,
      setNewTaskOpen,
    }),
    [searchOpen, accountOpen, newTaskOpen]
  )

  return (
    <MobileShellContext.Provider value={value}>
      {children}
    </MobileShellContext.Provider>
  )
}

export function useMobileShell(): MobileShellValue {
  const value = useContext(MobileShellContext)
  if (!value) {
    throw new Error("useMobileShell must be used within MobileShellProvider")
  }
  return value
}
