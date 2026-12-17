/**
 * 修改时间：2026-12-15 11:30:00 +08:00
 * 修改内容：复用统一 admin-routes 面包屑构建逻辑，修复多段子路径翻译缺失报错。
 * 修改模型：Gemini
 */

"use client"

import { usePathname, Link } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { ChevronRight, Home } from "lucide-react"
import { Fragment, useMemo } from "react"
import { buildAdminBreadcrumbs } from "@/components/admin/layout/admin-routes"

/**
 * 后台面包屑导航组件
 * @description 基于统一路由表安全生成面包屑，未注册路径段直接展示原文而不触发 i18n 异常
 */
export function Breadcrumb() {
  const pathname = usePathname()
  const t = useTranslations("admin")

  const crumbs = useMemo(() => buildAdminBreadcrumbs(pathname), [pathname])

  if (crumbs.length <= 1) return null

  return (
    <nav aria-label="breadcrumb" className="flex min-h-11 items-center gap-1 overflow-x-auto py-2 text-sm text-muted-foreground">
      <Link
        href="/admin"
        className="flex shrink-0 items-center gap-1 rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Home className="h-3.5 w-3.5" />
        <span className="sr-only">{t("dashboard")}</span>
      </Link>

      {crumbs.slice(1).map((crumb, index) => {
        const isLast = index === crumbs.length - 2
        const displayLabel = crumb.isTranslationKey ? t(crumb.label) : crumb.label
        return (
          <Fragment key={crumb.href}>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            {isLast ? (
              <span className="max-w-[180px] truncate font-medium text-foreground">
                {displayLabel}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="max-w-[140px] truncate rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {displayLabel}
              </Link>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
