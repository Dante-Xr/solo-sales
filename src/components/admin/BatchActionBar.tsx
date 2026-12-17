/**
 * ============================================
 * 批量操作栏组件
 * ============================================
 * 修改时间：2026-12-16 15:30:00 +08:00
 * 修改内容：防止窄桌面视口下选中计数与操作按钮文字折行，并提升夜间模式悬浮层级对比度。
 * ============================================
 */
"use client"

import { ToggleRight, ToggleLeft, Trash2, X, Percent } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BatchActionBarProps {
  selectedCount: number
  onPublish: () => void
  onUnpublish: () => void
  onDelete: () => void
  onDiscount?: () => void
  onClear: () => void
  isZh: boolean
}

export function BatchActionBar({
  selectedCount,
  onPublish,
  onUnpublish,
  onDelete,
  onDiscount,
  onClear,
  isZh,
}: BatchActionBarProps) {
  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 overflow-x-auto rounded-full border border-border bg-card/95 px-5 py-3 shadow-xl backdrop-blur-md">
      <span className="shrink-0 whitespace-nowrap text-sm font-medium">
        {isZh ? "已选择" : "Selected"} {selectedCount} {isZh ? "项" : "items"}
      </span>

      <div className="h-6 w-px shrink-0 bg-border" />

      <Button variant="outline" size="sm" onClick={onPublish} className="shrink-0 gap-1 whitespace-nowrap">
        <ToggleRight className="w-4 h-4 text-success" />
        {isZh ? "上架" : "Publish"}
      </Button>

      <Button variant="outline" size="sm" onClick={onUnpublish} className="shrink-0 gap-1 whitespace-nowrap">
        <ToggleLeft className="w-4 h-4" />
        {isZh ? "下架" : "Unpublish"}
      </Button>

      <Button variant="outline" size="sm" onClick={onDelete} className="shrink-0 gap-1 whitespace-nowrap text-destructive hover:text-destructive">
        <Trash2 className="w-4 h-4" />
        {isZh ? "删除" : "Delete"}
      </Button>

      {onDiscount && (
        <Button variant="outline" size="sm" onClick={onDiscount} className="shrink-0 gap-1 whitespace-nowrap">
          <Percent className="w-4 h-4" />
          {isZh ? "折扣" : "Discount"}
        </Button>
      )}

      <div className="h-6 w-px shrink-0 bg-border" />

      <Button variant="ghost" size="sm" onClick={onClear} className="shrink-0 gap-1 whitespace-nowrap">
        <X className="w-4 h-4" />
        {isZh ? "取消" : "Clear"}
      </Button>
    </div>
  )
}