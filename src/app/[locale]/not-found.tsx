/**
 * 修改时间：2026-12-16 16:52:00 +08:00
 * 修改内容：新增多语言自定义 404 页面，提供顶栏底栏与返回首页/逛逛商品引导。
 * 修改模型：Gemini
 */
"use client"

import { Link } from "@/i18n/navigation"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { StorefrontPageLayout } from "@/components/storefront/StorefrontPageLayout"
import { Home, Search, Compass } from "lucide-react"
import { useTranslations } from "next-intl"

export default function LocaleNotFoundPage() {
  const t = useTranslations()

  return (
    <StorefrontPageLayout title={t("notFound.title")} showBack>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Compass className="h-10 w-10" aria-hidden="true" />
        </div>
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">404</p>
        <h1 className="mb-3 text-2xl font-bold text-foreground sm:text-3xl">{t("notFound.title")}</h1>
        <p className="mb-8 text-sm text-muted-foreground sm:text-base">{t("notFound.description")}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-10 rounded-full bg-brand px-6 text-brand-foreground hover:bg-brand/90"
            )}
          >
            <Home className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("notFound.backToHome")}
          </Link>
          <Link
            href="/search"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-10 rounded-full px-6"
            )}
          >
            <Search className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("notFound.browseProducts")}
          </Link>
        </div>
      </div>
    </StorefrontPageLayout>
  )
}
