/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：接入统一 ProductCard 与全局心愿单，移除 whileInView 留白逻辑并优化多端网格密度。
 * 修改模型：Gemini
 */

"use client"

import * as React from "react"
import {
  House,
  Laptop,
  PackagePlus,
  Shirt,
  Sparkles,
  Watch,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { ProductCard } from "@/components/storefront/ProductCard"
import type { ProductItem } from "./HomeCarouselClient"

export type StorefrontCategory = {
  id: string
  name: string
}

const CATEGORY_STYLES = [
  { icon: House, className: "bg-sky-100 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300" },
  { icon: Laptop, className: "bg-amber-100 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300" },
  { icon: Watch, className: "bg-rose-100 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300" },
  { icon: Shirt, className: "bg-violet-100 text-violet-600 dark:bg-violet-400/15 dark:text-violet-300" },
  { icon: Sparkles, className: "bg-emerald-100 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300" },
]

const CATEGORY_TRANSLATION_KEYS: Record<string, string> = {
  technology: "categoryTechnology",
  lifestyle: "categoryLifestyle",
  "smart home": "categorySmartHome",
  "digital accessories": "categoryDigitalAccessories",
  fitness: "categoryFitness",
  "creative life": "categoryCreativeLife",
}

/**
 * 首页精选商品展示区
 * @description 提供分类胶囊筛选与响应式商品网格，复用统一 ProductCard 原子组件
 */
export function EnhancedProductShowcase({
  products,
  categories,
}: {
  products: ProductItem[]
  categories: StorefrontCategory[]
}) {
  const router = useRouter()
  const t = useTranslations("homeEnhance")
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string | null>(null)

  const availableCategories = React.useMemo(
    () => categories.filter((category) => products.some((product) => product.categoryId === category.id)),
    [categories, products]
  )
  const filteredProducts = React.useMemo(
    () =>
      selectedCategoryId
        ? products.filter((product) => product.categoryId === selectedCategoryId)
        : products,
    [products, selectedCategoryId]
  )

  const displayCategoryName = (name: string) => {
    const translationKey = CATEGORY_TRANSLATION_KEYS[name.trim().toLowerCase()]
    return translationKey ? t(translationKey) : name
  }

  return (
    <section id="products" className="bg-background py-12 sm:py-16">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-brand">{t("eyebrow")}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-normal text-foreground sm:text-4xl">
              {t("title")}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => router.push("/products")}
            className="min-h-0 text-sm font-medium text-muted-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("viewAll")} <span aria-hidden="true">›</span>
          </button>
        </div>

        {availableCategories.length > 0 && (
          <div className="mt-8 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
            {availableCategories.map((category, index) => {
              const categoryStyle = CATEGORY_STYLES[index % CATEGORY_STYLES.length]
              const Icon = categoryStyle.icon
              const isSelected = category.id === selectedCategoryId
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(isSelected ? null : category.id)}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-0 shrink-0 items-center gap-3 rounded-full border px-4 py-3 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "border-brand bg-brand text-brand-foreground shadow-sm"
                      : "border-border bg-card text-foreground hover:border-brand/50 hover:shadow-sm"
                  }`}
                >
                  <span
                    className={`grid size-8 place-items-center rounded-full ${
                      isSelected ? "bg-white/15 text-white" : categoryStyle.className
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  {displayCategoryName(category.name)}
                </button>
              )
            })}
          </div>
        )}

        {filteredProducts.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <PackagePlus className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-4 font-semibold text-foreground">{t("emptyTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("emptyDescription")}</p>
            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              className="mt-5 min-h-0 text-sm font-semibold text-brand hover:underline"
            >
              {t("clearFilter")}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryLabel={product.categoryName ? displayCategoryName(product.categoryName) : t("uncategorized")}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
