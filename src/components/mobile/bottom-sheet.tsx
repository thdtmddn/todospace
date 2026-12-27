"use client"

import type { ReactNode } from "react"
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import { cn } from "cn"

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"

export function BottomSheet({
  open,
  onOpenChange,
  title,
  hideTitle = false,
  description,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  hideTitle?: boolean
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
      showSwipeHandle
    >
      <DrawerPrimitive.VirtualKeyboardProvider>
        <DrawerContent
          className={cn(
            "data-[swipe-axis=y]:[--drawer-content-max-height:92dvh] data-[swipe-direction=down]:rounded-t-2xl",
            className
          )}
        >
          <DrawerHeader className={cn(hideTitle && "sr-only")}>
            <DrawerTitle className="line-clamp-2 break-words">
              {title}
            </DrawerTitle>
            {description && (
              <DrawerDescription className="sr-only">
                {description}
              </DrawerDescription>
            )}
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            {children}
          </div>
        </DrawerContent>
      </DrawerPrimitive.VirtualKeyboardProvider>
    </Drawer>
  )
}
