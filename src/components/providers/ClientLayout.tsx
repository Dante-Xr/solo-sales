/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：在非 admin 路由全局挂载 EnhancedChatbot，并在详情/购物车页隐藏冲突的 BottomNav。
 * 修改模型：Gemini
 */

"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useLocale } from "next-intl"
import { Toaster } from "sonner"
import { BottomNav } from "@/components/storefront/BottomNav"
import EnhancedChatbot from "@/components/chatbot/EnhancedChatbot"
import { useSession } from "@/lib/auth-client"

const CHAT_SESSION_STORAGE_KEY = "solo:chat-session-id"

/**
 * 全局客户端壳层组件
 * @description 负责挂载移动端底部导航、Toast 通知与全站 AI 导购浮窗，并避免在拥有专属底栏的页面冲突叠加
 */
export function ClientLayout() {
  const pathname = usePathname()
  const locale = useLocale()
  const { data: session } = useSession()
  const [chatSessionId, setChatSessionId] = useState<string>("")

  const isAdminRoute =
    /^\/(?:zh|en)\/admin(?:\/|$)/.test(pathname) || /^\/admin(?:\/|$)/.test(pathname)

  // 商品详情页与购物车页自带固定底部购买/结账栏，隐藏全局 BottomNav 防止层级重叠
  const hasDedicatedActionBar =
    /^\/(?:zh|en)\/(?:product|cart)(?:\/|$)/.test(pathname) ||
    /^\/(?:product|cart)(?:\/|$)/.test(pathname)

  const showBottomNav = !isAdminRoute && !hasDedicatedActionBar
  const normalizedLocale = locale === "en" ? "en" : "zh"

  useEffect(() => {
    if (typeof window === "undefined") return
    let existing = window.sessionStorage.getItem(CHAT_SESSION_STORAGE_KEY)
    if (!existing) {
      existing =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `chat-${Date.now()}`
      window.sessionStorage.setItem(CHAT_SESSION_STORAGE_KEY, existing)
    }
    setChatSessionId(existing)
  }, [])

  return (
    <>
      {showBottomNav && <BottomNav />}
      {!isAdminRoute && chatSessionId && (
        <EnhancedChatbot
          sessionId={chatSessionId}
          userId={session?.user?.id}
          userEmail={session?.user?.email}
          locale={normalizedLocale}
        />
      )}
      <Toaster
        position="bottom-center"
        richColors
        toastOptions={{ className: showBottomNav ? "mb-20 md:mb-4" : "mb-4" }}
      />
    </>
  )
}
