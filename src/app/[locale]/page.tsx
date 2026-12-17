/**
 * 修改时间：2026-05-02 21:59:08 +08:00
 * 修改内容：首页商品读取改为复用带 Prisma 断连重试的服务层，避免页面直接访问数据库绕过容错逻辑。
 * 修改模型：gpt-5.5
 */
import type { ProductItem } from "@/components/storefront/HomeCarouselClient"
import { EnhancedProductShowcase, type StorefrontCategory } from "@/components/storefront/EnhancedProductShowcase"
import { StorefrontHeaderClient } from "@/components/storefront/StorefrontHeaderClient"
import { HeroBanner } from "@/components/storefront/HeroBanner"
import { FeatureSection } from "@/components/storefront/FeatureSection"
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter"
import { ViewportWrapper } from "@/components/storefront/ViewportWrapper"
import { WelcomeModalWrapper } from "@/components/storefront/WelcomeModalWrapper"
import {
  getFeaturedProducts as getFeaturedProductsFromService,
  getStorefrontCategories,
} from "@/server/services/product-service"

const FALLBACK_PRODUCTS: ProductItem[] = []

const FALLBACK_CATEGORIES: StorefrontCategory[] = [
  { id: "technology", name: "Technology" },
  { id: "lifestyle", name: "Lifestyle" },
]

async function getFeaturedProducts(): Promise<ProductItem[]> {
  try {
    const result = await getFeaturedProductsFromService()
    return result.products
  } catch (error: unknown) {
    // 商品读取失败时保留页面结构，避免展示虚构商品。
    console.error("Error fetching featured products:", error)
    // 暂无可展示的商品。
    return FALLBACK_PRODUCTS
  }
}

export default async function Storefront() {
  // Wrap everything in try-catch to prevent 502 errors
  let products: ProductItem[]
  let categories: StorefrontCategory[] = FALLBACK_CATEGORIES
  try {
    const [featuredProducts, storefrontCategories] = await Promise.all([
      getFeaturedProducts(),
      getStorefrontCategories().catch((error) => {
        console.error("Error fetching storefront categories:", error)
        return FALLBACK_CATEGORIES
      }),
    ])
    products = featuredProducts
    categories = storefrontCategories
  } catch (error) {
    console.error("Critical error in Storefront page:", error)
    // 商品不可用时保留页面结构。
    products = FALLBACK_PRODUCTS
  }

  return (
    <ViewportWrapper>
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="w-full max-w-[1440px] mx-auto relative">
        <StorefrontHeaderClient />

        <main className="flex flex-col pb-16">
          <HeroBanner />

          <EnhancedProductShowcase products={products} categories={categories} />

          <section className="w-full">
            <FeatureSection />
          </section>

          <section className="w-full">
            <StorefrontFooter />
          </section>
        </main>

        <WelcomeModalWrapper />
      </div>
    </div>
    </ViewportWrapper>
  )
}
