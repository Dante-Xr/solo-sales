/**
 * 修改时间：2026-12-17 09:03:00 +08:00
 * 修改内容：添加 mounted 守卫，确保 SSR 与客户端水合首帧节点一致，消除持久化视口模式引发的水合报错。
 * 修改模型：Gemini
 */
"use client"

import { ReactNode, useEffect, useState } from "react"
import { useViewportModeStore } from "@/stores/useViewportModeStore"

export function ViewportWrapper({ children }: { children: ReactNode }) {
  const { mode } = useViewportModeStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    if (mode === "mobile") {
      const meta = document.querySelector('meta[name="viewport"]')
      if (meta) {
        meta.setAttribute("content", "width=375, initial-scale=1, maximum-scale=1")
      }
    } else {
      const meta = document.querySelector('meta[name="viewport"]')
      if (meta) {
        meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=5")
      }
    }
  }, [mode, mounted])

  if (mounted && mode === "mobile") {
    return (
      <div data-viewport="mobile" className="min-h-screen bg-background">
        {children}
      </div>
    )
  }

  return <>{children}</>
}
