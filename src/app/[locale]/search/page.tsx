/**
 * 修改时间：2026-12-16 17:30:00 +08:00
 * 修改内容：搜索页初始状态改为加载中空列表，仅在接口失败或空数据时降级演示数据，消除首帧计数跳变。
 * 修改模型：Gemini
 */


/**
 * ============================================
 * 搜索结果页面
 * ============================================
 * 功能说明：
 *   - 搜索商品并展示结果（优先请求真实商品接口，失败时安全回退）
 *   - PC 端：左侧筛选栏 + 右侧结果区
 *   - 移动端：紧凑卡片网格 + Sheet 弹出筛选
 *   - 排序功能（默认/价格/销量）
 * ============================================
 */

"use client"

import { Suspense, useState, useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { StorefrontPageLayout } from "@/components/storefront/StorefrontPageLayout"
import { SearchFilterSidebar } from "@/components/storefront/SearchFilterSidebar"
import { ProductCard } from "@/components/storefront/ProductCard"
import { ProductGridSkeleton } from "@/components/storefront/ProductGridClient"
import {
  buildSearchFilterHref,
  getInitialSearchFilters,
  getVisibleSearchProducts,
  type SearchFilters,
  type SearchProductSortType,
} from "@/lib/search-products"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

/** 搜索商品数据结构 */
interface SearchProduct {
  id: string
  name: string
  price: number
  originalPrice: number
  image: string
  sales: number
  category: string
  rating: number
  inStock: boolean
  stock?: number
}

/** 排序类型 */
type SortType = SearchProductSortType

/** 兜底演示商品数据 */
const MOCK_PRODUCTS: SearchProduct[] = [
  {
    id: "prod_mock_001",
    name: "TikTok爆款便携加湿器 | 带RGB氛围灯",
    price: 29.99,
    originalPrice: 49.99,
    image: "https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&q=80&w=1000",
    sales: 1580,
    category: "home",
    rating: 4.5,
    inStock: true,
    stock: 40,
  },
  {
    id: "prod_mock_002",
    name: "网红发光手机壳 | 磁吸充电",
    price: 19.99,
    originalPrice: 29.99,
    image: "https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&q=80&w=1000",
    sales: 2340,
    category: "electronics",
    rating: 4.2,
    inStock: true,
    stock: 80,
  },
  {
    id: "prod_mock_003",
    name: "蓝牙无线运动耳机 | 防汗降噪",
    price: 39.99,
    originalPrice: 59.99,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1000",
    sales: 892,
    category: "electronics",
    rating: 4.7,
    inStock: true,
    stock: 25,
  },
  {
    id: "prod_mock_004",
    name: "迷你便携投影仪 | 家用高清",
    price: 89.99,
    originalPrice: 129.99,
    image: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&q=80&w=1000",
    sales: 456,
    category: "electronics",
    rating: 3.8,
    inStock: false,
    stock: 0,
  },
  {
    id: "prod_mock_005",
    name: "智能手表 GPS 心率监测",
    price: 59.99,
    originalPrice: 99.99,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=1000",
    sales: 1203,
    category: "electronics",
    rating: 4.1,
    inStock: true,
    stock: 15,
  },
]

/** 排序选项列表 */
const SORT_OPTIONS: { key: SortType; labelKey: string }[] = [
  { key: "default", labelKey: "sortDefault" },
  { key: "priceAsc", labelKey: "sortPriceAsc" },
  { key: "priceDesc", labelKey: "sortPriceDesc" },
  { key: "sales", labelKey: "sortSales" },
]

function SearchPageContent() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const t = useTranslations("search")

  const query = searchParams.get("q") || ""
  const searchParamString = searchParams.toString()
  const [searchInput, setSearchInput] = useState(query)
  const [filters, setFilters] = useState<SearchFilters>(() =>
    getInitialSearchFilters(searchParams)
  )
  const [sortType, setSortType] = useState<SortType>("default")
  const [sortOpen, setSortOpen] = useState(false)
  const [catalogProducts, setCatalogProducts] = useState<SearchProduct[]>([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)

  const buildFilterHref = (nextFilters: SearchFilters) => {
    return buildSearchFilterHref(query, nextFilters) || pathname
  }

  useEffect(() => {
    setFilters(getInitialSearchFilters(new URLSearchParams(searchParamString)))
  }, [searchParamString])

  // 优先从真实商品 API 获取数据，若请求失败或暂无数据则回退至演示数据
  useEffect(() => {
    let active = true
    setIsLoadingProducts(true)
    fetch("/api/products?limit=40")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload?.success) return
        const list = Array.isArray(payload.data?.list)
          ? payload.data.list
          : Array.isArray(payload.data?.products)
            ? payload.data.products
            : Array.isArray(payload.data)
              ? payload.data
              : []
        if (list.length > 0) {
          const mapped: SearchProduct[] = list.map((item: Record<string, unknown>) => {
            const price = Number(item.price ?? 0)
            const stock = typeof item.stock === "number" ? item.stock : 20
            const categoryObj = item.category as { name?: string } | undefined
            return {
              id: String(item.id),
              name: String(item.name ?? ""),
              price,
              originalPrice: Number(item.originalPrice ?? Math.round(price * 1.4 * 100) / 100),
              image:
                Array.isArray(item.images) && item.images.length > 0
                  ? String(item.images[0])
                  : String(item.image ?? "https://picsum.photos/seed/product/800/800"),
              sales: Number(item.sales ?? (item._count as { orderItems?: number } | undefined)?.orderItems ?? 0),
              category: String(categoryObj?.name ?? item.categoryName ?? item.categoryId ?? "electronics").toLowerCase(),
              rating: Number(item.rating ?? 4.8),
              inStock: stock > 0,
              stock,
            }
          })
          setCatalogProducts(mapped)
        } else {
          setCatalogProducts(MOCK_PRODUCTS)
        }
      })
      .catch(() => {
        // 离线或演示环境下保留兜底商品
        if (active) setCatalogProducts(MOCK_PRODUCTS)
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false)
      })

    return () => {
      active = false
    }
  }, [])

  /** 搜索表单提交 */
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(`/search?q=${encodeURIComponent(searchInput)}`)
  }

  /** 筛选 + 排序后的结果 */
  const filteredResults = getVisibleSearchProducts(catalogProducts, query, filters, sortType)

  const renderSortBar = () => (
    <div className="flex items-center gap-2">
      {SORT_OPTIONS.map((opt) => (
        <Button
          key={opt.key}
          variant={sortType === opt.key ? "default" : "ghost"}
          size="sm"
          className={sortType === opt.key ? "bg-brand text-brand-foreground hover:bg-brand/90" : ""}
          onClick={() => setSortType(opt.key)}
        >
          {t(opt.labelKey)}
        </Button>
      ))}
    </div>
  )

  return (
    <StorefrontPageLayout title={t("title")} showBack showDecorBg>
      <div className="p-3 lg:p-6">
        {/* 移动端搜索栏 */}
        <form onSubmit={handleSearch} className="relative mb-4 lg:hidden">
          <Input
            type="search"
            placeholder={t("searchPlaceholder")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pr-12"
          />
          <Button type="submit" variant="ghost" size="icon" className="absolute top-0 right-0">
            <Search className="h-5 w-5" />
          </Button>
        </form>

        {/* 标题 + 结果数量（PC 端） */}
        <div className="mb-4 hidden items-center gap-4 lg:flex">
          <h1 className="text-2xl font-bold">
            {query ? `"${query}" ${t("searchResults")}` : t("allProducts")}
          </h1>
          <span className="text-muted-foreground">
            {filteredResults.length} {t("productsFound")}
          </span>
        </div>

        {/* 移动端：筛选 + 排序按钮行 */}
        <div className="mb-3 flex items-center gap-2 lg:hidden">
          <Sheet>
            <SheetTrigger render={<Button variant="outline" size="sm" className="gap-1.5" />}>
              <SlidersHorizontal className="h-4 w-4" />
              {t("filterButton")}
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{t("filterButton")}</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-4">
                <SearchFilterSidebar
                  filters={filters}
                  onFilterChange={setFilters}
                  getFilterHref={buildFilterHref}
                  searchQuery={query}
                />
              </div>
            </SheetContent>
          </Sheet>

          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setSortOpen(!sortOpen)}
            >
              <ArrowUpDown className="h-4 w-4" />
              {t("sortButton")}
            </Button>
            {sortOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setSortOpen(false)}
                />
                <div className="absolute top-full left-0 z-50 mt-1 min-w-[140px] rounded-md border bg-popover py-1 shadow-md">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`w-full px-3 py-2 text-left text-sm transition-colors hover:bg-muted ${
                        sortType === opt.key ? "font-medium text-brand" : ""
                      }`}
                      onClick={() => {
                        setSortType(opt.key)
                        setSortOpen(false)
                      }}
                    >
                      {t(opt.labelKey)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 主体：PC 端左侧筛选 + 右侧结果 */}
        <div className="flex gap-6">
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="sticky top-20">
              <SearchFilterSidebar
                filters={filters}
                onFilterChange={setFilters}
                getFilterHref={buildFilterHref}
                searchQuery={query}
              />
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-4 hidden items-center gap-2 border-b pb-3 lg:flex">
              {renderSortBar()}
            </div>

            {isLoadingProducts ? (
              <ProductGridSkeleton count={6} />
            ) : filteredResults.length === 0 ? (
              <div className="py-20 text-center">
                <Search className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
                <div className="mb-4 text-lg text-muted-foreground">
                  {t("noProductsFound")}
                </div>
                <Button variant="outline" onClick={() => router.push("/")}>
                  {t("backToHome")}
                </Button>
              </div>
            ) : (
              /* 单一响应式商品网格：消除移动端与桌面端重复 DOM 节点 */
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                {filteredResults.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={{
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      originalPrice: product.originalPrice,
                      image: product.image,
                      sales: product.sales,
                      stock: product.stock ?? (product.inStock ? 20 : 0),
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </StorefrontPageLayout>
  )
}

/** 加载中占位 */
function SearchLoading() {
  const t = useTranslations("search")
  return (
    <StorefrontPageLayout title={t("title")} showBack>
      <div className="p-4">
        <ProductGridSkeleton count={6} />
      </div>
    </StorefrontPageLayout>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchLoading />}>
      <SearchPageContent />
    </Suspense>
  )
}
