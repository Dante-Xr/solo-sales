/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：外置 CartItemRow 组件，展示已选规格标签并接入 PriceDisplay 与真实 productId 结账。
 * 修改模型：Gemini
 */

/**
 * 修改时间：2026-12-16 16:54:00 +08:00
 * 修改内容：支持 ?checkout=1 查询参数自动唤起结账弹窗（配合 /checkout 重定向路由）。
 * 修改模型：Gemini
 */

"use client"

import { Suspense, useEffect, useState, useMemo } from "react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, ShieldCheck, Truck, RotateCcw } from "lucide-react"
import { useCartStore, type CartItem } from "@/stores/useCartStore"
import { useTranslations } from "next-intl"
import { EnhancedCheckoutModal } from "@/components/checkout/EnhancedCheckoutModal"
import { StorefrontPageLayout } from "@/components/storefront/StorefrontPageLayout"
import { PriceDisplay } from "@/components/storefront/PriceDisplay"
import { CouponInput } from "@/components/checkout/CouponInput"
import { UpsellRecommendation } from "@/components/checkout/UpsellRecommendation"
import { SwipeToDelete } from "@/components/storefront/SwipeToDelete"
import { toast } from "sonner"

const FREE_SHIPPING_THRESHOLD = 50

interface CartItemRowProps {
  item: CartItem
  isMobile?: boolean
  onToggleSelect: (id: string) => void
  onQuantityChange: (id: string, delta: number) => void
  onRemove: (id: string) => void
}

/**
 * 购物车单行商品组件（外置避免父状态变化时整树重挂载）
 */
function CartItemRow({
  item,
  isMobile = false,
  onToggleSelect,
  onQuantityChange,
  onRemove,
}: CartItemRowProps) {
  const t = useTranslations()
  const subtotal = item.price * item.quantity
  const discount = item.originalPrice ? (item.originalPrice - item.price) * item.quantity : 0
  const variantEntries = item.variant ? Object.entries(item.variant).filter(([, v]) => Boolean(v)) : []

  return (
    <div className={`flex items-center gap-3 ${isMobile ? "p-3" : "p-4"} transition-colors`}>
      <button
        type="button"
        onClick={() => onToggleSelect(item.id)}
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all ${
          item.selected
            ? "border-brand bg-brand text-white"
            : "border-muted-foreground/30 hover:border-brand/50"
        }`}
        aria-label={item.selected ? t("cart.deselect") : t("cart.select")}
      >
        {item.selected && (
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 6l3 3 5-5" />
          </svg>
        )}
      </button>

      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
        <Image src={item.image} alt={item.name} fill className="object-cover" sizes="80px" />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className={`line-clamp-2 font-medium ${isMobile ? "text-xs" : "text-sm"}`}>{item.name}</h3>
        {variantEntries.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {variantEntries.map(([key, value]) => {
              const label =
                key === "color"
                  ? t("product.color")
                  : key === "size"
                    ? t("product.size")
                    : key
              return (
                <span
                  key={key}
                  className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground capitalize"
                >
                  {label}: {value}
                </span>
              )
            })}
          </div>
        )}
        <div className="mt-1">
          <PriceDisplay price={item.price} originalPrice={item.originalPrice} size="sm" />
        </div>

        {isMobile && (
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center overflow-hidden rounded-lg border">
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent active:bg-accent/80"
                onClick={() => onQuantityChange(item.id, -1)}
                aria-label={t("cart.decrease")}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent active:bg-accent/80"
                onClick={() => onQuantityChange(item.id, 1)}
                aria-label={t("cart.increase")}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="text-sm font-bold tabular-nums text-foreground">${subtotal.toFixed(2)}</span>
          </div>
        )}

        {!isMobile && discount > 0 && (
          <span className="mt-1 inline-block rounded bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand">
            -${discount.toFixed(2)}
          </span>
        )}
      </div>

      {!isMobile && (
        <>
          <div className="flex items-center overflow-hidden rounded-lg border">
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent active:bg-accent/80"
              onClick={() => onQuantityChange(item.id, -1)}
              aria-label={t("cart.decrease")}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent active:bg-accent/80"
              onClick={() => onQuantityChange(item.id, 1)}
              aria-label={t("cart.increase")}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="w-24 text-right">
            <span className="font-bold tabular-nums text-foreground">${subtotal.toFixed(2)}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(item.id)}
            aria-label={t("common.delete")}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </>
      )}
    </div>
  )
}

function CartPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const t = useTranslations()
  const {
    cart,
    removeFromCart,
    updateQuantity,
    toggleSelect,
    toggleSelectAll,
    removeSelected,
    selectedTotal,
    selectedCount,
    isAllSelected,
  } = useCartStore()
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 从 /checkout 重定向进入时，若已有选中商品则自动打开结算弹窗
  useEffect(() => {
    if (mounted && searchParams.get("checkout") === "1" && selectedCount > 0) {
      setIsCheckoutOpen(true)
    }
  }, [mounted, searchParams, selectedCount])

  const shippingFee = useMemo(() => (selectedTotal >= FREE_SHIPPING_THRESHOLD ? 0 : 5.99), [selectedTotal])
  const finalTotal = useMemo(() => Math.max(0, selectedTotal - couponDiscount + shippingFee), [selectedTotal, couponDiscount, shippingFee])
  const freeShippingProgress = useMemo(() => Math.min(100, (selectedTotal / FREE_SHIPPING_THRESHOLD) * 100), [selectedTotal])
  const freeShippingRemaining = useMemo(() => Math.max(0, FREE_SHIPPING_THRESHOLD - selectedTotal), [selectedTotal])

  const handleRemoveSelected = () => {
    const count = cart.filter((item) => item.selected).length
    if (count === 0) return
    removeSelected()
    toast.success(t("cart.removedCount", { count }))
  }

  const handleRemoveSingle = (id: string) => {
    removeFromCart(id)
    toast.success(t("cart.itemRemoved"))
  }

  const handleQuantityChange = (id: string, delta: number) => {
    const item = cart.find((i) => i.id === id)
    if (!item) return
    const newQty = item.quantity + delta
    if (newQty < 1) {
      removeFromCart(id)
      toast.success(t("cart.itemRemoved"))
      return
    }
    updateQuantity(id, newQty)
  }

  const renderOrderSummary = () => (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <h2 className="mb-3 text-base font-bold">{t("checkout.orderSummary")}</h2>

      {freeShippingRemaining > 0 && (
        <div className="mb-4 rounded-lg border border-brand/10 bg-brand/5 p-3">
          <p className="mb-2 text-xs text-muted-foreground">
            {t("cart.freeShippingRemaining", { amount: freeShippingRemaining.toFixed(2) })}
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-gradient-from to-brand-gradient-to transition-all duration-500"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>
      )}
      {freeShippingRemaining <= 0 && selectedTotal > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 p-3">
          <Truck className="h-4 w-4 shrink-0 text-success" />
          <p className="text-xs font-medium text-success">{t("cart.freeShippingAchieved")}</p>
        </div>
      )}

      <div className="mb-4 space-y-2 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>
            {t("cart.subtotal")} ({selectedCount} {t("cart.items")})
          </span>
          <span className="tabular-nums">${selectedTotal.toFixed(2)}</span>
        </div>
        {couponDiscount > 0 && (
          <div className="flex justify-between text-success">
            <span>{t("cart.couponDiscount")}</span>
            <span className="tabular-nums">-${couponDiscount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-muted-foreground">
          <span>{t("cart.shipping")}</span>
          <span>
            {shippingFee === 0 ? (
              <span className="font-medium text-success">{t("cart.free")}</span>
            ) : (
              <span className="tabular-nums">${shippingFee.toFixed(2)}</span>
            )}
          </span>
        </div>
        <div className="flex justify-between border-t pt-2 text-base font-bold">
          <span>{t("common.total")}</span>
          <span className="tabular-nums text-price">${finalTotal.toFixed(2)}</span>
        </div>
      </div>

      <div className="mb-4">
        <CouponInput onApply={(_, discount) => setCouponDiscount(discount)} onRemove={() => setCouponDiscount(0)} />
      </div>

      <Button
        size="default"
        className="hidden md:inline-flex h-11 w-full rounded-full bg-brand text-sm text-brand-foreground shadow-lg hover:bg-brand/90"
        onClick={() => setIsCheckoutOpen(true)}
        disabled={selectedCount === 0}
      >
        {t("cart.checkout")} {selectedCount > 0 ? `(${selectedCount})` : ""}
      </Button>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="flex flex-col items-center gap-1 text-center">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">{t("cart.securePayment")}</span>
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <Truck className="h-4 w-4 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">{t("cart.freeShippingLabel")}</span>
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <RotateCcw className="h-4 w-4 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">{t("cart.easyReturns")}</span>
        </div>
      </div>

      <p className="mt-3 text-center text-[10px] text-muted-foreground">{t("checkout.secureCheckout")}</p>
    </div>
  )

  const renderEmptyCart = () => (
    <div className="rounded-xl border bg-card shadow-sm">
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <ShoppingBag className="mb-4 h-16 w-16 text-muted-foreground/30" />
        <p className="mb-1 text-base font-medium text-foreground">{t("cart.empty")}</p>
        <p className="mb-4 text-sm">{t("cart.emptyHint")}</p>
        <Button onClick={() => router.push("/")} className="rounded-full bg-brand text-brand-foreground hover:bg-brand/90">
          {t("common.shopNow")} <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  )

  return (
    <StorefrontPageLayout title={t("cart.title")} showBack>
      <div className="p-3 pb-28 md:pb-6">
        {!mounted ? (
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-xl border bg-card" />
            <div className="h-44 animate-pulse rounded-xl border bg-card" />
          </div>
        ) : cart.length === 0 ? (
          renderEmptyCart()
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className={`flex h-4 w-4 items-center justify-center rounded border transition-all ${
                    isAllSelected
                      ? "border-brand bg-brand text-white"
                      : "border-muted-foreground/30 hover:border-brand/50"
                  }`}
                  aria-label={isAllSelected ? t("cart.deselectAll") : t("cart.selectAll")}
                >
                  {isAllSelected && (
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 6l3 3 5-5" />
                    </svg>
                  )}
                </button>
                <span className="text-sm text-muted-foreground">{t("cart.selectAll")}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  {t("cart.selectedCount", { count: selectedCount })}
                </span>
                {selectedCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-destructive hover:text-destructive"
                    onClick={handleRemoveSelected}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    {t("cart.deleteSelected")}
                  </Button>
                )}
              </div>
            </div>

            {/* PC 端双栏布局 */}
            <div className="hidden md:flex md:gap-6">
              <div className="md:w-2/3">
                <div className="divide-y rounded-xl border bg-card shadow-sm">
                  {cart.map((item) => (
                    <CartItemRow
                      key={item.id}
                      item={item}
                      onToggleSelect={toggleSelect}
                      onQuantityChange={handleQuantityChange}
                      onRemove={handleRemoveSingle}
                    />
                  ))}
                </div>
                <div className="mt-4">
                  <UpsellRecommendation />
                </div>
              </div>
              <div className="md:w-1/3">
                <div className="sticky top-20">{renderOrderSummary()}</div>
              </div>
            </div>

            {/* 移动端布局 */}
            <div className="md:hidden">
              <div className="divide-y rounded-xl border bg-card shadow-sm">
                {cart.map((item) => (
                  <SwipeToDelete key={item.id} onDelete={() => handleRemoveSingle(item.id)}>
                    <CartItemRow
                      item={item}
                      isMobile
                      onToggleSelect={toggleSelect}
                      onQuantityChange={handleQuantityChange}
                      onRemove={handleRemoveSingle}
                    />
                  </SwipeToDelete>
                ))}
              </div>
              <div className="mt-4">{renderOrderSummary()}</div>
              <div className="mt-4">
                <UpsellRecommendation />
              </div>
            </div>
          </>
        )}
      </div>

      {/* 移动端固定底部结账栏 */}
      {mounted && cart.length > 0 && selectedCount > 0 && (
        <div className="fixed right-0 bottom-0 left-0 z-50 border-t bg-background/95 backdrop-blur-md md:hidden safe-area-pb">
          <div className="flex items-center gap-3 p-3">
            <div className="shrink-0">
              <div className="text-xl font-black tabular-nums text-price">${finalTotal.toFixed(2)}</div>
              <div className="text-[10px] text-muted-foreground">{t("cart.itemCount", { count: selectedCount })}</div>
            </div>
            <Button
              size="lg"
              className="h-12 flex-1 rounded-full bg-brand text-brand-foreground hover:bg-brand/90"
              onClick={() => setIsCheckoutOpen(true)}
            >
              {t("cart.checkout")} ({selectedCount})
            </Button>
          </div>
        </div>
      )}

      <EnhancedCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        product={{ name: `${t("cart.title")} (${selectedCount})`, price: finalTotal }}
        isCart={true}
        cartItems={cart
          .filter((item) => item.selected)
          .map((item) => ({
            id: item.productId || item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          }))}
        cartTotal={finalTotal}
      />
    </StorefrontPageLayout>
  )
}

export default function CartPage() {
  return (
    <Suspense fallback={null}>
      <CartPageContent />
    </Suspense>
  )
}
