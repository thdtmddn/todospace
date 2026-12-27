"use client"

import { usePathname } from "next/navigation"

import { toAppPath } from "@/lib/view-mode"

/** 모바일 rewrite 때문에 서버는 `/m/…`, 브라우저는 `/…`를 보므로 접두어를 떼어 맞춘다. */
export function useAppPathname(): string {
  return toAppPath(usePathname())
}
