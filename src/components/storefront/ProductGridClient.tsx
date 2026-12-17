/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：复用统一 ProductCard，拆分加载骨架屏与空商品引导状态。
 * 修改模型：Gemini
 */

"use client"

import * as React from "react"
import { PackageSearch } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import type { ProductItem } from "./HomeCarouselClient"
import { ProductCard } from "@/components/storefront/ProductCard"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"

export function ProductCardSkeleton() {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-border/50 animate-pulse">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="mt-3 flex items-center gap-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-4 w-12" />
        </div>
      </div>
    </div>
  )
}

/** 商品网格骨架屏 - 加载态占位 */
export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="w-full px-3 py-4">
      <Skeleton className="mb-4 h-6 w-24" />
      {/* 响应式多列网格：2/3/4 列自适应 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: count }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}

/** 商品网格 - 响应式多列布局 */
export function ProductGridClient({
  products,
  isLoading,
}: {
  products: ProductItem[]
  isLoading?: boolean
}) {
  const t = useTranslations("product")
  const commonT = useTranslations("common")
  const router = useRouter()

  if (isLoading) {
    return <ProductGridSkeleton />
  }

  if (!products || products.length === 0) {
    return (
      <div className="mx-auto my-8 max-w-md rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <PackageSearch className="mx-auto mb-3 h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
        <p className="text-base font-semibold text-foreground">{t("notFound")}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-5"
          onClick={() => router.push("/")}
        >
          {commonT("backToHome")}
        </Button>
      </div>
    )
  }

  return (
    <div className="w-full px-3 py-4">
      <h2 className="mb-4 text-base font-bold">{t("featured")}</h2>
      {/* 响应式多列网格：2/3/4 列自适应 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}
