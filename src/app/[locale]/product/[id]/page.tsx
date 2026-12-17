"use client"

/**
 * 修改时间：2026-12-16 17:10:00 +08:00
 * 修改内容：接入真实评论统计替换硬编码假评分、移除虚假购买弹窗、补充购买数量步进器与全站页脚。
 * 修改模型：Gemini
 */

import { useState, useEffect, useCallback, useRef } from "react"
import { useParams } from "next/navigation"
import { useRouter } from "@/i18n/navigation"
import useEmblaCarousel from "embla-carousel-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Star, ShoppingCart, Heart, ChevronDown, ChevronUp, X, ZoomIn, Minus, Plus } from "lucide-react"
import { EnhancedCheckoutModal } from "@/components/checkout/EnhancedCheckoutModal"
import { useCartStore } from "@/stores/useCartStore"
import { useWishlistStore } from "@/stores/useWishlistStore"
import { useTranslations, useLocale } from "next-intl"
import { ProductItem } from "@/components/storefront/HomeCarouselClient"
import { ShareMenu } from "@/components/storefront/ShareMenu"
import { ViewportWrapper } from "@/components/storefront/ViewportWrapper"
import { StorefrontHeaderClient } from "@/components/storefront/StorefrontHeaderClient"
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter"
import { PriceDisplay } from "@/components/storefront/PriceDisplay"
import { VariantSelector, SelectedVariant } from "@/components/product/VariantSelector"
import { RelatedProducts } from "@/components/product/RelatedProducts"
import { TrustBar } from "@/components/product/TrustBadges"
import { ProductReviews } from "@/components/product/ProductReviews"
import { CountdownTimer } from "@/components/product/CountdownTimer"
import { StockBadge } from "@/components/product/StockBadge"
import { ProductDetailSkeleton } from "@/components/product/ProductDetailSkeleton"
import Image from "next/image"

// 默认促销结束时间只在模块加载时计算一次，避免组件渲染期间调用非纯函数。
const DEFAULT_SALE_END = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const t = useTranslations()
  const locale = useLocale()
  const { addToCart } = useCartStore()
  const { isInWishlist, toggleWishlist } = useWishlistStore()
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [product, setProduct] = useState<ProductItem | null>(null)
  const [productImages, setProductImages] = useState<string[]>([])
  const [categoryId, setCategoryId] = useState<string>("")
  const [selectedVariant, setSelectedVariant] = useState<SelectedVariant>({})
  const [variantError, setVariantError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [descExpanded, setDescExpanded] = useState(false)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [showImageModal, setShowImageModal] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, totalReviews: 0 })
  const [shareUrl, setShareUrl] = useState("")
  const variantBoxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setShareUrl(window.location.href)
  }, [])

  // 移动端 embla 轮播
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true })
  const [selectedIndex, setSelectedIndex] = useState(0)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  useEffect(() => {
    const productId = params.id as string
    if (!productId) return

    fetch(`/api/products/${productId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          const p = data.data
          const price =
            typeof p.price === "object"
              ? p.price.toNumber
                ? p.price.toNumber()
                : Number(p.price)
              : Number(p.price)
          setProduct({
            id: p.id,
            name: p.name,
            description: p.description,
            price,
            originalPrice: Math.round(price * 1.4 * 100) / 100,
            image: p.images?.[0] || "",
            sales: p._count?.orderItems ?? 0,
            stock: p.stock,
          })
          setProductImages(p.images?.length > 0 ? p.images : [p.images?.[0] || ""])
          setCategoryId(p.categoryId || p.category?.id || "")
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))

    // 同步读取真实商品评价统计，确保头部评分与下方评价区完全一致
    fetch(`/api/reviews?productId=${productId}&page=1&pageSize=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (result?.success && result.data?.stats) {
          setReviewStats({
            averageRating: Number(result.data.stats.averageRating ?? 0),
            totalReviews: Number(result.data.stats.totalReviews ?? 0),
          })
        }
      })
      .catch(() => {})
  }, [params.id])

  if (loading) {
    return (
      <ViewportWrapper>
        <div className="min-h-screen bg-background">
          <StorefrontHeaderClient showBack backHref="/" />
          <main className="mx-auto max-w-[1440px] p-4 md:p-6">
            <ProductDetailSkeleton />
          </main>
        </div>

        <StorefrontFooter />
      </ViewportWrapper>
    )
  }

  if (!product) {
    return (
      <ViewportWrapper>
        <div className="min-h-screen bg-background">
          <StorefrontHeaderClient showBack backHref="/" />
          <div className="flex min-h-[60vh] items-center justify-center p-4">
            <div className="text-center">
              <h1 className="mb-4 text-xl font-bold">{t("product.notFound")}</h1>
              <Button onClick={() => router.push("/")}>{t("common.backToHome")}</Button>
            </div>
          </div>
        </div>
      </ViewportWrapper>
    )
  }

  const detailProduct = {
    ...product,
    rating: reviewStats.totalReviews > 0 ? Number(reviewStats.averageRating.toFixed(1)) : 0,
    reviews: reviewStats.totalReviews,
    quantity,
    description: product.description || t("product.description"),
  }

  const maxStock = Math.max(1, product.stock ?? 99)
  const isOutOfStock = (product.stock ?? 0) <= 0
  const shareTitle = `${detailProduct.name} - ${t("product.checkThisOut")}`
  const shareText = t("product.shareText", { name: detailProduct.name, price: detailProduct.price })

  /** 校验规格是否选择完整（颜色与尺码） */
  const validateVariantSelection = (): boolean => {
    if (!selectedVariant.color || !selectedVariant.size) {
      setVariantError(true)
      variantBoxRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" })
      toast.warning(
        locale === "zh"
          ? "请先选择商品颜色和尺码"
          : "Please select color and size first"
      )
      return false
    }
    setVariantError(false)
    return true
  }

  const handleVariantChange = (nextVariant: SelectedVariant) => {
    setSelectedVariant(nextVariant)
    if (nextVariant.color && nextVariant.size) {
      setVariantError(false)
    }
  }

  const handleAddToCart = () => {
    if (isOutOfStock) return
    if (!validateVariantSelection()) return

    addToCart(
      {
        id: detailProduct.id,
        productId: detailProduct.id,
        name: detailProduct.name,
        price: detailProduct.price,
        originalPrice: detailProduct.originalPrice,
        image: detailProduct.image,
        variant: { ...selectedVariant },
      },
      quantity
    )

    toast.success(t("homeEnhance.addedToCart", { name: detailProduct.name }), {
      action: {
        label: t("nav.cart"),
        onClick: () => router.push("/cart"),
      },
    })
  }

  const handleBuyNow = () => {
    if (isOutOfStock) return
    if (!validateVariantSelection()) return
    setIsCheckoutOpen(true)
  }

  const inWishlist = isInWishlist(product.id)
  const stockStatusLabel = isOutOfStock ? t("urgency.soldOut") : t("product.inStock")

  return (
    <ViewportWrapper>
      <div className="relative min-h-screen bg-background pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="mx-auto w-full max-w-[1440px]">
          <StorefrontHeaderClient title={detailProduct.name} showBack backHref="/" />

          <main className="p-3 md:p-6">
            {/* 移动端布局 */}
            <div className="md:hidden">
              <div className="mb-2">
                <div className="mb-1 flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        detailProduct.reviews > 0 && i < Math.round(detailProduct.rating)
                          ? "fill-warning text-warning"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-xs text-muted-foreground">
                    {detailProduct.reviews > 0
                      ? `${detailProduct.rating.toFixed(1)} (${detailProduct.reviews})`
                      : t("product.noReviewsYet")}
                  </span>
                </div>
                <h1 className="text-lg font-bold leading-tight">{detailProduct.name}</h1>
              </div>

              <div className="mb-3">
                <PriceDisplay
                  price={detailProduct.price}
                  originalPrice={detailProduct.originalPrice}
                  size="lg"
                  showDiscountBadge
                />
              </div>

              {/* 图片画廊 - embla 轮播手势滑动 */}
              <div className="mb-3">
                <div className="overflow-hidden" ref={emblaRef}>
                  <div className="flex">
                    {productImages.map((img, idx) => (
                      <div key={idx} className="w-full flex-none">
                        <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                          {productImages.length > 0 && (
                            <Image
                              src={img}
                              alt={`${detailProduct.name} ${idx + 1}`}
                              fill
                              className="cursor-zoom-in object-cover"
                              onClick={() => {
                                setSelectedImageIndex(idx)
                                setShowImageModal(true)
                              }}
                              sizes="(max-width: 768px) 100vw, 50vw"
                              priority={idx === 0}
                            />
                          )}
                          {idx === 0 && (
                            <Badge className="absolute top-2 left-2 z-10 bg-brand text-xs text-brand-foreground">
                              {t("product.limitedOffer")}
                            </Badge>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            aria-label={inWishlist ? t("product.removeFromWishlist") : t("product.addToWishlist")}
                            className="absolute top-2 right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm"
                          >
                            <Heart className={`h-5 w-5 ${inWishlist ? "fill-destructive text-destructive" : ""}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedImageIndex(idx)
                              setShowImageModal(true)
                            }}
                            aria-label="Zoom image"
                            className="absolute right-2 bottom-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm"
                          >
                            <ZoomIn className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {productImages.length > 1 && (
                  <div className="mt-3 flex justify-center gap-1.5">
                    {productImages.map((_, i) => (
                      <button
                        type="button"
                        key={i}
                        className={`h-2 rounded-full transition-all ${
                          i === selectedIndex ? "w-4 bg-brand" : "w-2 bg-muted-foreground/30"
                        }`}
                        onClick={() => emblaApi?.scrollTo(i)}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <StockBadge stock={product.stock ?? 0} />
                <CountdownTimer targetDate={product.saleEndsAt || DEFAULT_SALE_END} label={t("product.saleEndsIn")} />
              </div>

              <div className="mb-3">
                <p className={`text-sm leading-relaxed text-muted-foreground ${descExpanded ? "" : "line-clamp-3"}`}>
                  {detailProduct.description}
                </p>
                {detailProduct.description.length > 120 && (
                  <button
                    type="button"
                    onClick={() => setDescExpanded(!descExpanded)}
                    className="mt-1 flex items-center gap-0.5 text-xs font-medium text-primary"
                  >
                    {descExpanded ? t("product.showLess") : t("product.showMore")}
                    {descExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                )}
              </div>

              <div
                className={`mb-3 rounded-xl transition-colors ${
                  variantError ? "border border-destructive bg-destructive/5 p-3" : ""
                }`}
              >
                <VariantSelector selectedVariant={selectedVariant} onSelect={handleVariantChange} />
                {variantError && (
                  <p className="mt-2 text-xs font-medium text-destructive">
                    {locale === "zh" ? "请选择颜色和尺码后再加入购物车" : "Please select color and size"}
                  </p>
                )}
              </div>

              <div className="mb-3">
                <TrustBar />
              </div>

              <Card className="mb-3">
                <CardContent className="p-3">
                  <h3 className="mb-2 text-sm font-bold">{t("product.details")}</h3>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between border-b py-1">
                      <span className="text-muted-foreground">{t("product.sku")}</span>
                      <span className="text-xs">{product.id.slice(0, 8)}...</span>
                    </div>
                    <div className="flex justify-between border-b py-1">
                      <span className="text-muted-foreground">{t("product.rating")}</span>
                      <span className={detailProduct.reviews > 0 ? "text-warning" : "text-muted-foreground"}>
                        {detailProduct.reviews > 0 ? `${detailProduct.rating.toFixed(1)} / 5.0` : t("product.noReviewsYet")}
                      </span>
                    </div>
                    <div className="flex justify-between border-b py-1">
                      <span className="text-muted-foreground">{t("product.sales")}</span>
                      <span>
                        {detailProduct.sales} {t("product.units")}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">{t("product.stock")}</span>
                      <span className={isOutOfStock ? "font-medium text-destructive" : "text-success"}>
                        {stockStatusLabel}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="mb-3">
                <ShareMenu title={shareTitle} text={shareText} url={shareUrl} />
              </div>
            </div>

            {/* PC端布局：左图右信息 */}
            <div className="hidden md:flex md:gap-6 lg:gap-8">
              <div className="md:w-1/2 md:self-start md:sticky md:top-20 lg:w-5/12">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                  {productImages.length > 0 && (
                    <Image
                      src={productImages[selectedImageIndex]}
                      alt={detailProduct.name}
                      fill
                      className="cursor-zoom-in object-cover"
                      onClick={() => setShowImageModal(true)}
                      sizes="50vw"
                      priority
                    />
                  )}
                  <Badge className="absolute top-3 left-3 z-10 bg-brand text-brand-foreground">
                    {t("product.limitedOffer")}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={inWishlist ? t("product.removeFromWishlist") : t("product.addToWishlist")}
                    className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm"
                  >
                    <Heart className={`h-5 w-5 ${inWishlist ? "fill-destructive text-destructive" : ""}`} />
                  </button>
                </div>
                {productImages.length > 1 && (
                  <div className="mt-3 flex gap-2">
                    {productImages.map((img, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`relative h-20 w-20 overflow-hidden rounded-xl border-2 ${
                          idx === selectedImageIndex ? "border-primary" : "border-transparent"
                        }`}
                      >
                        <Image src={img} alt={`${detailProduct.name} ${idx + 1}`} fill className="object-cover" sizes="80px" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0 md:w-1/2 lg:w-7/12">
                <div className="mb-3">
                  <div className="mb-1 flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          detailProduct.reviews > 0 && i < Math.round(detailProduct.rating)
                            ? "fill-warning text-warning"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-xs text-muted-foreground">
                      {detailProduct.reviews > 0
                        ? `${detailProduct.rating.toFixed(1)} (${detailProduct.reviews})`
                        : t("product.noReviewsYet")}
                    </span>
                  </div>
                  <h1 className="text-xl font-bold leading-tight lg:text-2xl">{detailProduct.name}</h1>
                </div>

                <div className="mb-4">
                  <PriceDisplay
                    price={detailProduct.price}
                    originalPrice={detailProduct.originalPrice}
                    size="lg"
                    showDiscountBadge
                  />
                </div>

                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <StockBadge stock={product.stock ?? 0} />
                  <CountdownTimer targetDate={product.saleEndsAt || DEFAULT_SALE_END} label={t("product.saleEndsIn")} />
                </div>

                <div
                  ref={variantBoxRef}
                  className={`mb-4 rounded-xl transition-colors ${
                    variantError ? "border border-destructive bg-destructive/5 p-3" : ""
                  }`}
                >
                  <VariantSelector selectedVariant={selectedVariant} onSelect={handleVariantChange} />
                  {variantError && (
                    <p className="mt-2 text-xs font-medium text-destructive">
                      {locale === "zh" ? "请选择颜色和尺码后再加入购物车" : "Please select color and size"}
                    </p>
                  )}
                </div>

                {/* 购买数量步进器 */}
                <div className="mb-4 flex items-center gap-4">
                  <span className="text-sm font-medium text-foreground">{t("product.quantity")}</span>
                  <div className="flex items-center overflow-hidden rounded-lg border border-border">
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent disabled:opacity-40"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={isOutOfStock || quantity <= 1}
                      aria-label={t("cart.decrease")}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center text-muted-foreground transition-colors hover:bg-accent disabled:opacity-40"
                      onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                      disabled={isOutOfStock || quantity >= maxStock}
                      aria-label={t("cart.increase")}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mb-4 flex flex-wrap gap-2 sm:flex-nowrap">
                  <Button
                    variant="outline"
                    className="h-11 min-w-[120px] flex-1 rounded-full border-brand text-brand hover:bg-brand/5"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                  >
                    <ShoppingCart className="mr-2 h-4 w-4 shrink-0" />
                    {isOutOfStock ? t("urgency.soldOut") : t("cart.addToCart")}
                  </Button>
                  <Button
                    className="h-11 min-w-[120px] flex-1 rounded-full bg-brand text-brand-foreground hover:bg-brand/90"
                    onClick={handleBuyNow}
                    disabled={isOutOfStock}
                  >
                    {isOutOfStock ? t("urgency.soldOut") : t("product.buyNow")}
                  </Button>
                </div>

                <div className="mb-4">
                  <TrustBar />
                </div>

                <Tabs defaultValue="description" className="mb-4">
                  <TabsList variant="line">
                    <TabsTrigger value="description">{t("product.description")}</TabsTrigger>
                    <TabsTrigger value="specs">{t("product.specifications")}</TabsTrigger>
                    <TabsTrigger value="reviews">{t("product.reviews")}</TabsTrigger>
                  </TabsList>
                  <TabsContent value="description" className="mt-4">
                    <p className="text-sm leading-relaxed text-muted-foreground">{detailProduct.description}</p>
                  </TabsContent>
                  <TabsContent value="specs" className="mt-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between border-b py-1.5">
                            <span className="text-muted-foreground">{t("product.sku")}</span>
                            <span>{product.id.slice(0, 8)}...</span>
                          </div>
                          <div className="flex justify-between border-b py-1.5">
                            <span className="text-muted-foreground">{t("product.rating")}</span>
                            <span className={detailProduct.reviews > 0 ? "text-warning" : "text-muted-foreground"}>
                              {detailProduct.reviews > 0 ? `${detailProduct.rating.toFixed(1)} / 5.0` : t("product.noReviewsYet")}
                            </span>
                          </div>
                          <div className="flex justify-between border-b py-1.5">
                            <span className="text-muted-foreground">{t("product.sales")}</span>
                            <span>
                              {detailProduct.sales} {t("product.units")}
                            </span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-muted-foreground">{t("product.stock")}</span>
                            <span className={isOutOfStock ? "font-medium text-destructive" : "text-success"}>
                              {stockStatusLabel}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="reviews" className="mt-4">
                    <ProductReviews productId={product.id} />
                  </TabsContent>
                </Tabs>

                <div className="mb-4">
                  <ShareMenu title={shareTitle} text={shareText} url={shareUrl} />
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-6">
              {categoryId && <RelatedProducts categoryId={categoryId} currentProductId={product.id} />}
              <div className="md:hidden">
                <ProductReviews productId={product.id} />
              </div>
            </div>
          </main>
        </div>

        <StorefrontFooter />

        {/* 移动端底部购买栏 */}
        <div className="fixed right-0 bottom-0 left-0 z-50 border-t bg-background/95 backdrop-blur-md md:hidden safe-area-pb">
          <div className="flex items-center gap-2 p-2 px-3">
            <div className="shrink-0">
              <PriceDisplay
                price={detailProduct.price}
                originalPrice={detailProduct.originalPrice}
                size="sm"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-11 flex-1 rounded-full border-brand text-brand hover:bg-brand/5"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
            >
              <ShoppingCart className="mr-1 h-4 w-4" />
              {isOutOfStock ? t("urgency.soldOut") : t("cart.addToCart")}
            </Button>
            <Button
              size="sm"
              className="h-11 flex-1 rounded-full bg-brand text-brand-foreground hover:bg-brand/90"
              onClick={handleBuyNow}
              disabled={isOutOfStock}
            >
              {isOutOfStock ? t("urgency.soldOut") : t("product.buyNow")}
            </Button>
          </div>
        </div>

        {/* 图片大图弹窗 */}
        {showImageModal && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90"
            onClick={() => setShowImageModal(false)}
          >
            <button
              type="button"
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
              onClick={() => setShowImageModal(false)}
              aria-label={t("common.close")}
            >
              <X className="h-6 w-6 text-white" />
            </button>
            <div className="relative m-4 h-full max-h-[80vh] w-full max-w-4xl">
              <Image
                src={productImages[selectedImageIndex]}
                alt={detailProduct.name}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </div>
            {productImages.length > 1 && (
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
                {productImages.map((img, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedImageIndex(idx)
                    }}
                    className={`h-12 w-12 overflow-hidden rounded-xl border-2 ${
                      idx === selectedImageIndex ? "border-white" : "border-white/30"
                    }`}
                  >
                    <Image src={img} alt={`${detailProduct.name} ${idx + 1}`} width={48} height={48} className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <EnhancedCheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          product={detailProduct}
        />
      </div>
    </ViewportWrapper>
  )
}
