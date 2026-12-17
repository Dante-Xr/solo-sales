/**
 * 修改时间：2026-12-15 12:00:00 +08:00
 * 修改内容：新建后台列表通用加载骨架屏、请求失败重试与空数据引导状态组件。
 * 修改模型：Gemini
 */

"use client"

import { AlertCircle, Inbox, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useLocale } from "next-intl"

interface AdminTableStateProps {
  /** 是否处于加载中 */
  loading: boolean
  /** 请求是否出错（如网络异常或 403 无权限） */
  error?: boolean
  /** 自定义错误文案 */
  errorMessage?: string
  /** 列表数据是否为空 */
  isEmpty: boolean
  /** 自定义空状态文案 */
  emptyMessage?: string
  /** 空状态附加操作按钮 */
  emptyAction?: React.ReactNode
  /** 重试回调函数 */
  onRetry?: () => void
  /** 骨架屏行数，默认 5 */
  skeletonRows?: number
  /** 正常数据内容 */
  children: React.ReactNode
}

/**
 * 后台列表统一状态容器
 * @description 统一收口加载骨架屏、错误提示与重试、空状态引导，防止接口失败时误导显示“暂无数据”
 */
export function AdminTableState({
  loading,
  error = false,
  errorMessage,
  isEmpty,
  emptyMessage,
  emptyAction,
  onRetry,
  skeletonRows = 5,
  children,
}: AdminTableStateProps) {
  const locale = useLocale()
  const isZh = locale === "zh"

  if (loading) {
    return (
      <div className="space-y-3 py-2" aria-busy="true" aria-label={isZh ? "加载中" : "Loading"}>
        {Array.from({ length: skeletonRows }, (_, index) => (
          <div key={index} className="flex items-center gap-4 rounded-lg border border-border/60 p-3.5">
            <Skeleton className="h-5 w-24 shrink-0" />
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="h-5 w-24 shrink-0" />
            <Skeleton className="h-7 w-20 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center"
      >
        <AlertCircle className="mb-3 h-10 w-10 text-destructive" aria-hidden="true" />
        <p className="text-sm font-medium text-destructive">
          {errorMessage || (isZh ? "数据加载失败或无访问权限，请稍后重试" : "Failed to load data or insufficient permissions")}
        </p>
        {onRetry && (
          <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {isZh ? "重新加载" : "Retry"}
          </Button>
        )}
      </div>
    )
  }

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
        <Inbox className="mb-3 h-10 w-10 text-muted-foreground/50" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          {emptyMessage || (isZh ? "暂无数据" : "No data found")}
        </p>
        {emptyAction && <div className="mt-4">{emptyAction}</div>}
      </div>
    )
  }

  return <>{children}</>
}
