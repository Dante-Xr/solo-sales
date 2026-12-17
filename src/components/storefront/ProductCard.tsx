/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：新建全站统一商品卡片组件，接入全局心愿单与常驻加购 CTA。
 * 修改模型：Gemini
 */

"use client"

import * as React from "react"
import Image from "next/image"
import { Heart, PackagePlus, Star } from "lucide-react"
import { toast } from "sonner"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { useCartStore } from "@/stores/useCartStore"
import { useWishlistStore } from "@/stores/useWishlistStore"
import { StockBadge } from "@/components/product/StockBadge"
import { PriceDisplay } from "@/components/storefront/PriceDisplay"
import type { ProductItem } from "@/components/storefront/HomeCarouselClient"
import { cn } from "@/lib/utils"

interface ProductCardProps {
  /** 商品数据 */
  product: ProductItem
  /** 分类展示名称（可选） */
  categoryLabel?: string
  /** 卡片密度变体：default 用于常规网格，compact 用于移动端紧凑双列 */
  variant?: "default" | "compact"
  /** 是否展示心愿单按钮 */
  showWishlist?: boolean
  /** 是否展示快捷加购按钮 */
  showQuickAdd?: boolean
  /** 是否展示库存状态角标 */
  showStockBadge?: boolean
  /** 附加容器样式 */
  className?: string
}

function getDiscountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price) return 0
  return Math.round((1 - price / originalPrice) * 100)
}

function formatSalesCount(sales: number): string {
  return sales >= 1000 ? `${(sales / 1000).toFixed(1)}k` : String(sales)
}

/**
 * 全站统一商品卡片原子组件
 * @description 统一首页、商品列表页与搜索页的视觉与转化交互，接入全局心愿单与购物车状态
 */
export const ProductCard = React.memo(function ProductCard({
  product,
  categoryLabel,
  variant = "default",
  showWishlist = true,
  showQuickAdd = true,
  showStockBadge = true,
  className,
}: ProductCardProps) {
  const router = useRouter()
  const addToCart = useCartStore((state) => state.addToCart)
  const wishlist = useWishlistStore((state) => state.wishlist)
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist)
  const productT = useTranslations("product")
  const homeT = useTranslations("homeEnhance")

  const isCompact = variant === "compact"
  const discount = getDiscountPercent(product.price, product.originalPrice)
  const isWishlisted = wishlist.includes(product.id)
  const isOutOfStock = typeof product.stock === "number" && product.stock <= 0

  const navigateToDetail = () => {
    router.push(`/product/${product.id}`)
  }

  const handleToggleWishlist = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    toggleWishlist(product.id)
  }

  const handleQuickAdd = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (isOutOfStock) return
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.image,
    })
    toast.success(homeT("addedToCart", { name: product.name }))
  }

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all duration-200 hover:border-brand/30 hover:shadow-xl",
        className
      )}
    >
      {/* 图片区域 */}
      <button
        type="button"
        onClick={navigateToDetail}
        className="relative block min-h-0 w-full overflow-hidden bg-muted text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className={cn("relative w-full overflow-hidden", isCompact ? "aspect-square" : "aspect-[1.08]")}>
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes={
              isCompact
                ? "(max-width: 639px) 50vw, 33vw"
                : "(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
            }
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {discount > 0 && (
            <span className="absolute top-3 left-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-brand-foreground shadow-sm">
              -{discount}%
            </span>
          )}
        </div>
      </button>

      {/* 内容区域 */}
      <div className={cn("relative flex flex-1 flex-col", isCompact ? "p-3" : "p-4 sm:p-5")}>
        {showWishlist && (
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? productT("removeFromWishlist") : productT("addToWishlist")}
            aria-pressed={isWishlisted}
            className={cn(
              "absolute right-3 grid min-h-0 min-w-0 place-items-center rounded-full border bg-card shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCompact ? "-top-5 size-9" : "-top-6 right-4 size-10 sm:size-11",
              isWishlisted ? "border-brand text-brand" : "border-border text-muted-foreground"
            )}
          >
            <Heart className={cn(isCompact ? "size-4" : "size-5", isWishlisted && "fill-current")} aria-hidden="true" />
          </button>
        )}

        {/* 分类与库存 */}
        {(categoryLabel || (showStockBadge && typeof product.stock === "number" && product.stock <= 50)) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 pr-8">
            {categoryLabel && (
              <span className="text-xs text-muted-foreground sm:text-sm">{categoryLabel}</span>
            )}
            {showStockBadge && typeof product.stock === "number" && (
              <StockBadge stock={product.stock} />
            )}
          </div>
        )}

        {/* 可点击标题 */}
        <button
          type="button"
          onClick={navigateToDetail}
          className="min-h-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <h3
            className={cn(
              "line-clamp-2 font-bold leading-snug text-foreground transition-colors group-hover:text-brand",
              isCompact ? "min-h-[2.25rem] text-xs sm:text-sm" : "min-h-[2.75rem] text-sm sm:text-base lg:text-lg"
            )}
          >
            {product.name}
          </h3>
        </button>

        {/* 销量 */}
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground sm:mt-3 sm:text-sm">
          <Star className="size-3.5 fill-amber-400 text-amber-400 sm:size-4" aria-hidden="true" />
          <span className="tabular-nums">
            {formatSalesCount(product.sales)} {productT("sold")}
          </span>
        </div>

        {/* 价格与常驻加购按钮 */}
        <div className={cn("mt-auto flex flex-wrap items-end justify-between gap-2 pt-3", !isCompact && "sm:pt-4")}>
          <PriceDisplay
            price={product.price}
            originalPrice={product.originalPrice}
            size={isCompact ? "sm" : "md"}
          />

          {showQuickAdd && (
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={isOutOfStock}
              aria-label={productT("addToCart")}
              className={cn(
                "inline-flex min-h-0 items-center justify-center gap-1.5 rounded-lg border font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                isCompact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs sm:text-sm",
                isOutOfStock
                  ? "border-border bg-muted text-muted-foreground"
                  : "border-border bg-secondary/80 text-foreground group-hover:border-brand group-hover:bg-brand group-hover:text-brand-foreground"
              )}
            >
              <PackagePlus className={cn(isCompact ? "size-3.5" : "size-4")} aria-hidden="true" />
              <span>{productT("addToCart")}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
})
