/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：改为直接复用 StorefrontHeaderClient，消除多套顶栏割裂。
 * 修改模型：Gemini
 */

"use client"

import { ViewportWrapper } from "@/components/storefront/ViewportWrapper"
import { StorefrontHeaderClient } from "@/components/storefront/StorefrontHeaderClient"
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter"

interface StorefrontPageLayoutProps {
  children: React.ReactNode
  title?: string
  showBack?: boolean
  backHref?: string
  headerRight?: React.ReactNode
  showDecorBg?: boolean
  showFooter?: boolean
}

/**
 * 店铺统一页面布局组件
 * @description 复用全站唯一 StorefrontHeaderClient、装饰背景和内容容器，
 *   通过 ViewportWrapper 包裹以支持视口模式切换。
 */
export function StorefrontPageLayout({
  children,
  title,
  showBack = false,
  backHref,
  headerRight,
  showDecorBg = false,
  showFooter = false,
}: StorefrontPageLayoutProps) {
  return (
    <ViewportWrapper>
      <StorefrontHeaderClient
        title={title}
        showBack={showBack}
        backHref={backHref}
        headerRight={headerRight}
      />

      {/* 装饰背景：两个模糊渐变圆 */}
      {showDecorBg && (
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-brand/5 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-brand/5 blur-3xl" />
        </div>
      )}

      {/* 主内容区 */}
      <main className="mx-auto max-w-[1440px]">
        {children}
      </main>

      {showFooter && <StorefrontFooter />}
    </ViewportWrapper>
  )
}
