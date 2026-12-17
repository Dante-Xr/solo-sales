/**
 * 修改时间：2026-05-02 22:14:07 +08:00
 * 修改内容：商品列表页改为复用服务层 storefront 查询，修复异步错误未被兜底捕获的问题。
 * 修改模型：gpt-5.5
 */
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { ProductGridClient } from "@/components/storefront/ProductGridClient"
import { StorefrontHeaderClient } from "@/components/storefront/StorefrontHeaderClient"
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter"
import { ViewportWrapper } from "@/components/storefront/ViewportWrapper"
import type { ProductItem } from "@/components/storefront/HomeCarouselClient"
import { getStorefrontProducts } from "@/server/services/product-service"

interface ProductsPageProps {
  searchParams: Promise<{ filter?: string; q?: string }>
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("products")
  return {
    title: `${t("title")} - SoloSales`,
    description: t("description"),
  }
}

const FALLBACK_PRODUCTS: ProductItem[] = []

async function getProducts(filter?: string): Promise<ProductItem[]> {
  try {
    return await getStorefrontProducts(filter)
  } catch (error: unknown) {
    // 商品读取失败时保留页面结构，避免展示虚构商品。
    console.error("Error fetching products:", error)
    return FALLBACK_PRODUCTS
  }
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { filter } = await searchParams
  const t = await getTranslations("products")
  const products = await getProducts(filter)

  const titles: Record<string, string> = {
    new: t("newArrivals"),
    best: t("bestSellers"),
    sale: t("sales"),
  }

  return (
    <ViewportWrapper>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <div className="w-full max-w-[1440px] mx-auto">
          <StorefrontHeaderClient />

          <main className="flex flex-col pb-16 px-4">
            <div className="py-8">
              <h1 className="text-2xl font-bold mb-2">
                {filter ? titles[filter] || t("allProducts") : t("allProducts")}
              </h1>
              <p className="text-muted-foreground">
                {t("productCount", { count: products.length })}
              </p>
            </div>

            <ProductGridClient products={products} isLoading={false} />
          </main>

          <StorefrontFooter />
        </div>
      </div>
    </ViewportWrapper>
  )
}
