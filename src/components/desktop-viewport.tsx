"use client"

import { useLayoutEffect } from "react"

import { isDesktopViewForced } from "@/lib/view-mode"

const DESKTOP_VIEWPORT = "width=1280"

/** 휴대폰에서 'PC 화면으로 보기'를 골랐으면 실제 PC 폭으로 그린다. */
export function DesktopViewport() {
  useLayoutEffect(() => {
    if (!isDesktopViewForced()) return
    const apply = () => {
      document
        .querySelectorAll('meta[name="viewport"]')
        .forEach((meta) => {
          if (meta.getAttribute("content") !== DESKTOP_VIEWPORT) {
            meta.setAttribute("content", DESKTOP_VIEWPORT)
          }
        })
    }
    apply()
    // 화면을 옮길 때 meta가 다시 그려질 수 있어 계속 지켜본다.
    const observer = new MutationObserver(apply)
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["content"],
    })
    return () => observer.disconnect()
  }, [])

  return null
}
