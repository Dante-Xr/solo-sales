/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：新建全站统一价格展示原子组件，规范两位小数与等宽数字排版。
 * 修改模型：Gemini
 */

"use client"

import { cn } from "@/lib/utils"

interface PriceDisplayProps {
  /** 当前售价 */
  price: number
  /** 原价（可选，高于现价时显示划线价） */
  originalPrice?: number
  /** 尺寸规格 */
  size?: "sm" | "md" | "lg"
  /** 是否显示折扣角标 */
  showDiscountBadge?: boolean
  /** 货币符号，默认 $ */
  currencySymbol?: string
  /** 附加样式类 */
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<PriceDisplayProps["size"]>, { current: string; original: string; badge: string }> = {
  sm: {
    current: "text-sm font-bold",
    original: "text-xs",
    badge: "px-1.5 py-0.5 text-[10px]",
  },
  md: {
    current: "text-lg sm:text-xl font-bold",
    original: "text-xs sm:text-sm",
    badge: "px-2 py-0.5 text-xs",
  },
  lg: {
    current: "text-2xl sm:text-3xl font-black",
    original: "text-sm sm:text-base",
    badge: "px-2.5 py-0.5 text-xs",
  },
}

/**
 * 统一价格展示原子组件
 * @description 强制使用等宽数字与两位小数对齐，仅当原价高于现价时展示划线原价与折扣标签
 */
export function PriceDisplay({
  price,
  originalPrice,
  size = "md",
  showDiscountBadge = false,
  currencySymbol = "$",
  className,
}: PriceDisplayProps) {
  const hasDiscount = typeof originalPrice === "number" && originalPrice > price
  const discountPercent = hasDiscount ? Math.round((1 - price / originalPrice) * 100) : 0
  const styles = SIZE_CLASSES[size]

  return (
    <div className={cn("inline-flex flex-wrap items-baseline gap-2", className)}>
      <span className={cn("tabular-nums text-price", styles.current)}>
        {currencySymbol}
        {price.toFixed(2)}
      </span>
      {hasDiscount && (
        <span className={cn("tabular-nums text-muted-foreground line-through", styles.original)}>
          {currencySymbol}
          {originalPrice.toFixed(2)}
        </span>
      )}
      {showDiscountBadge && discountPercent > 0 && (
        <span
          className={cn(
            "inline-flex items-center rounded-full bg-brand font-bold text-brand-foreground",
            styles.badge
          )}
        >
          -{discountPercent}%
        </span>
      )}
    </div>
  )
}
