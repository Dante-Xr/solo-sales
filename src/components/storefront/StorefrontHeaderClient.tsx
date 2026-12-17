/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：扩展 title/showBack/backHref/headerRight 支持，收口全站唯一前台顶栏。
 * 修改模型：Gemini
 */

/**
 * 修改时间：2026-12-16 17:40:00 +08:00
 * 修改内容：为返回与主题切换按钮补充多语言 aria-label，并添加 mounted 守卫消除深色模式水合差异。
 * 修改模型：Gemini
 */
"use client"

import { useEffect, useState } from "react"
import { Link, useRouter, usePathname } from "@/i18n/navigation"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { ShoppingBag, Sun, Moon, Search, ArrowLeft } from "lucide-react"
import { SearchBoxClient } from "@/components/storefront/SearchBoxClient"
import { UserMenu } from "@/components/storefront/UserMenu"
import { LanguageSwitcher } from "@/components/storefront/LanguageSwitcher"
import { ViewportModeToggle } from "@/components/storefront/ViewportModeToggle"
import { MobileMenu } from "@/components/storefront/MobileMenu"
import { useCartStore } from "@/stores/useCartStore"
import { useViewportModeStore } from "@/stores/useViewportModeStore"
import { useTheme } from "next-themes"

/** PC 端导航链接配置 */
const NAV_LINKS = [
  { href: "/", labelKey: "home" },
  { href: "/search", labelKey: "shop" },
  { href: "/about", labelKey: "about" },
  { href: "/contact", labelKey: "contact" },
] as const

export interface StorefrontHeaderClientProps {
  /** 子页标题（传入时显示面包屑或移动端标题） */
  title?: string
  /** 是否显示返回按钮 */
  showBack?: boolean
  /** 指定返回路径（默认调用 router.back()） */
  backHref?: string
  /** 右侧自定义扩展节点 */
  headerRight?: React.ReactNode
}

/**
 * 全站统一前台顶部导航栏
 * @description 收口首页、商品列表、搜索、详情与购物车页的顶栏视觉与交互规范
 */
export function StorefrontHeaderClient({
  title,
  showBack = false,
  backHref,
  headerRight,
}: StorefrontHeaderClientProps = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations("nav")
  const tCommon = useTranslations("common")
  const tTheme = useTranslations("theme")
  const { cartCount } = useCartStore()
  const { theme, setTheme } = useTheme()
  const { mode: viewportMode } = useViewportModeStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 首帧水合保持与 SSR 一致（cartCount = 0, desktop 模式），挂载后再应用持久化本地状态
  const isMobileView = mounted && viewportMode === "mobile"
  const displayCartCount = mounted ? cartCount : 0

  /* 移动端全屏搜索覆盖层状态 */
  const [searchOpen, setSearchOpen] = useState(false)

  const handleCartClick = () => {
    router.push("/cart")
  }

  const handleBack = () => {
    if (backHref) {
      router.push(backHref)
    } else {
      router.back()
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 shadow-sm backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between md:h-16">
          {/* 左侧：返回按钮 + Logo + 标题 / PC 端导航链接 */}
          <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
            {showBack && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 md:h-9 md:w-9"
                onClick={handleBack}
                aria-label={tCommon("back")}
              >
                <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
              </Button>
            )}

            <Link href="/" className="flex shrink-0 items-center gap-1.5 md:gap-2">
              <div className="grid size-8 place-items-center rounded-lg bg-foreground shadow-sm md:size-9">
                <span className="text-[10px] font-bold text-brand-foreground md:text-xs">S</span>
              </div>
              <span
                className={`text-sm font-bold text-foreground md:text-base ${
                  isMobileView ? (title ? "hidden" : "") : title ? "hidden sm:inline" : "hidden sm:inline"
                }`}
              >
                SoloSales
              </span>
            </Link>

            {title && (
              <span className="truncate text-sm font-semibold text-muted-foreground">
                <span className="hidden sm:inline">/ </span>
                {title}
              </span>
            )}

            {/* PC 端水平导航链接（仅 lg 显示且未传子页标题时展示，保持子页聚焦） */}
            {!title && (
              <nav className="ml-4 hidden items-center gap-1 lg:flex">
                {NAV_LINKS.map((link) => {
                  const isActive = pathname === link.href
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                        isActive
                          ? "bg-muted font-medium text-brand"
                          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                      }`}
                    >
                      {t(link.labelKey)}
                    </Link>
                  )
                })}
              </nav>
            )}
          </div>

          {/* 移动端：搜索图标 + 汉堡菜单 + 购物车 + 用户 */}
          <div className={`items-center gap-0 ${isMobileView ? "flex" : "flex lg:hidden"}`}>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSearchOpen(true)}
              aria-label={t("searchPlaceholder")}
            >
              <Search className="h-4 w-4" />
            </Button>
            <MobileMenu />
            <Button
              variant="ghost"
              size="icon"
              className="relative h-8 w-8"
              onClick={handleCartClick}
              aria-label={t("shoppingCart")}
            >
              <ShoppingBag className="h-4 w-4" />
              {displayCartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#b8132a] px-1 text-[10px] font-bold leading-none tabular-nums text-white ring-2 ring-background dark:bg-[#e11d48]">
                  {displayCartCount > 99 ? "99+" : displayCartCount}
                </span>
              )}
            </Button>
            <UserMenu />
          </div>

          {/* 桌面端：搜索框 */}
          <div className={`${isMobileView ? "hidden" : "hidden lg:flex"} mx-6 max-w-xl flex-1 items-center gap-2`}>
            <SearchBoxClient onSearch={() => {}} compact />
          </div>

          {/* 桌面端：右侧按钮组 */}
          <div className={`${isMobileView ? "hidden" : "hidden lg:flex"} items-center gap-0.5`}>
            <ViewportModeToggle />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={mounted && theme === "dark" ? tTheme("lightMode") : tTheme("darkMode")}
            >
              {mounted && theme === "dark" ? (
                <Sun className="h-4 w-4 text-foreground" />
              ) : (
                <Moon className="h-4 w-4 text-foreground" />
              )}
            </Button>
            <LanguageSwitcher />
            <Button
              variant="ghost"
              size="icon"
              className="relative h-9 w-9"
              onClick={handleCartClick}
              aria-label={t("shoppingCart")}
            >
              <ShoppingBag className="h-4 w-4" />
              {displayCartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#b8132a] px-1 text-[10px] font-bold leading-none tabular-nums text-white ring-2 ring-background dark:bg-[#e11d48]">
                  {displayCartCount > 99 ? "99+" : displayCartCount}
                </span>
              )}
            </Button>
            <UserMenu />
            {headerRight}
          </div>
        </div>
      </div>

      {/* 移动端全屏搜索覆盖层 */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-background/98 backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center gap-2 border-b border-border px-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={() => setSearchOpen(false)}
              aria-label={tCommon("back")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <SearchBoxClient onSearch={() => setSearchOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
