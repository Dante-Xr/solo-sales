/**
 * 修改时间：2026-12-16 16:05:00 +08:00
 * 修改内容：抽离后台统一页头组件 AdminPageHeader，统一图标尺寸、标题阶梯、副标题与右侧操作区换行对齐。
 * 修改模型：Gemini
 */

"use client"

import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface AdminPageHeaderProps {
  /** 标题左侧图标 */
  icon?: LucideIcon
  /** 页面主标题 */
  title: ReactNode
  /** 可选副标题或说明 */
  description?: ReactNode
  /** 标题旁的辅助徽章（如缓存状态） */
  badge?: ReactNode
  /** 右侧统计信息或操作按钮组 */
  actions?: ReactNode
  /** 自定义外层容器样式 */
  className?: string
}

/**
 * 管理后台统一页面头部组件
 * @description 统一各管理页面的标题排版与窄屏换行行为，减少重复页头 JSX
 */
export function AdminPageHeader({
  icon: Icon,
  title,
  description,
  badge,
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          {Icon && <Icon className="h-7 w-7 shrink-0 text-primary" aria-hidden="true" />}
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {actions}
        </div>
      )}
    </div>
  )
}
