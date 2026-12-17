/**
 * 修改时间：2026-12-15 15:05:00 +08:00
 * 修改内容：重构后台布局为纯 CSS 响应式断点（消除移动端首屏水合闪烁），统一内容区浅灰容器底色，并接入 RBAC 侧边栏菜单裁剪与共享权限上下文。
 * 修改模型：Gemini
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import { Link, usePathname, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { useTheme } from "next-themes"
import { useTranslations, useLocale } from "next-intl"
import {
  Menu,
  X,
  Sun,
  Moon,
  Globe,
  User,
  UserCircle,
  LogOut,
  Search,
} from "lucide-react"
import { Breadcrumb } from "@/components/admin/layout/Breadcrumb"
import { PageTabs } from "@/components/admin/layout/PageTabs"
import { GlobalSearch } from "@/components/admin/layout/GlobalSearch"
import { FavoritesList } from "@/components/admin/layout/FavoritesList"
import { RecentVisits } from "@/components/admin/layout/RecentVisits"
import {
  ADMIN_NAV_ITEMS,
  ADMIN_SYSTEM_ITEMS,
  filterAdminRoutes,
  getAdminTabFromPath,
  stripLocalePrefix,
} from "@/components/admin/layout/admin-routes"
import { useOptionalPermissions } from "@/hooks/usePermissions"
import { useAdminUIStore } from "@/stores/useAdminUIStore"

interface AdminLayoutProps {
  children: React.ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname()
  const isAuthPage = pathname.endsWith("/admin/login") || pathname.endsWith("/admin/reset-password")
  const router = useRouter()
  const t = useTranslations("admin")
  const locale = useLocale()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [themeMounted, setThemeMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const permissionContext = useOptionalPermissions()
  const adminUser = permissionContext?.admin ?? null
  const loading = permissionContext?.isLoading ?? false

  const setActiveTab = useAdminUIStore((s) => s.setActiveTab)
  const addTab = useAdminUIStore((s) => s.addTab)
  const addVisit = useAdminUIStore((s) => s.addVisit)
  const setSearchOpen = useAdminUIStore((s) => s.setSearchOpen)

  const cleanPathname = stripLocalePrefix(pathname)

  const accessContext = useMemo(
    () =>
      permissionContext
        ? {
            permissions: permissionContext.permissions,
            roleName: permissionContext.admin?.role?.name ?? null,
            isLoaded: !permissionContext.isLoading,
          }
        : null,
    [permissionContext]
  )

  const visibleMainItems = useMemo(
    () => filterAdminRoutes(ADMIN_NAV_ITEMS, accessContext),
    [accessContext]
  )

  const visibleSystemItems = useMemo(
    () => filterAdminRoutes(ADMIN_SYSTEM_ITEMS, accessContext),
    [accessContext]
  )

  /** 路径变化时同步标签页和访问记录 */
  useEffect(() => {
    if (isAuthPage) return
    const tab = getAdminTabFromPath(pathname)
    addTab(tab)
    setActiveTab(tab.id)
    addVisit(tab)
  }, [pathname, isAuthPage, addTab, setActiveTab, addVisit])

  useEffect(() => {
    setThemeMounted(true)
  }, [])

  /** 视口宽度回到桌面端断点时自动收起移动端抽屉，避免遮罩滞留 */
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const closeSidebar = () => setSidebarOpen(false)

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "PUT" })
      router.push("/admin/login")
    } catch (error: unknown) {
      console.error(t("logoutFailed"), error)
      router.push("/admin/login")
    }
  }

  const handleMenuClick = (action: string) => {
    setUserMenuOpen(false)
    switch (action) {
      case "profile":
        router.push("/admin/profile")
        break
      case "logout":
        void handleLogout()
        break
    }
  }

  /** 统一渲染侧边栏菜单列表，PC 固定栏与移动端抽屉共用同一套结构与 RBAC 裁剪规则 */
  const renderNavContent = (onNavigate?: () => void) => (
    <>
      {visibleMainItems.length > 0 && (
        <>
          <div className="mb-2 px-2 text-xs font-medium text-muted-foreground">{t("adminPanel")}</div>
          {visibleMainItems.map((item) => {
            const isActive =
              cleanPathname === item.href ||
              (item.href !== "/admin" && cleanPathname.startsWith(`${item.href}/`))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="text-sm font-medium">{t(item.label)}</span>
              </Link>
            )
          })}
        </>
      )}

      {visibleSystemItems.length > 0 && (
        <>
          <div className="mt-4 mb-2 px-2 text-xs font-medium text-muted-foreground">{t("systemManagement")}</div>
          {visibleSystemItems.map((item) => {
            const isActive = cleanPathname === item.href || cleanPathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="text-sm font-medium">{t(item.label)}</span>
              </Link>
            )
          })}
        </>
      )}

      <div className="mt-4 border-t border-border pt-2">
        <FavoritesList />
        <RecentVisits />
      </div>
    </>
  )

  const renderUserMenuDropdown = (containerClassName: string) => (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={() => setUserMenuOpen(false)}
      />
      <div className={containerClassName}>
        {!loading && adminUser && (
          <div className="px-4 py-3 border-b border-border bg-muted">
            <p className="font-medium text-sm truncate text-foreground">{adminUser.username}</p>
            <p className="text-xs text-muted-foreground truncate">{adminUser.email}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {t("role")}: {adminUser.role.label}
            </p>
          </div>
        )}
        <div className="py-1">
          <button
            type="button"
            onClick={() => handleMenuClick("profile")}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <UserCircle className="w-4 h-4 text-muted-foreground" />
            {t("profileLabel")}
          </button>
          <div className="border-t border-border my-1" />
          <button
            type="button"
            onClick={() => handleMenuClick("logout")}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <LogOut className="w-4 h-4" />
            {t("logout")}
          </button>
        </div>
      </div>
    </>
  )

  // 登录与重置密码页面位于 /admin 路由下，但不继承已认证后台布局外壳
  if (isAuthPage) return <>{children}</>

  return (
    <div className="min-h-screen bg-background">
      {/* 移动端顶部栏：纯 CSS 断点 lg:hidden 避免首屏水合闪烁 */}
      <header className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b border-border/80 bg-card/95 px-4 shadow-sm backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="p-2 -ml-2 rounded-md hover:bg-muted active:bg-muted/80"
          aria-label={t("openMenu")}
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className="font-semibold text-base">{t("shopName")}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="p-2 rounded-md hover:bg-muted"
            aria-label={t("search.placeholder")}
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="p-2 rounded-md hover:bg-muted"
            aria-label={t("userMenu")}
          >
            <User className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => router.push(pathname, { locale: locale === "zh" ? "en" : "zh" })}
            className="p-2 rounded-md hover:bg-muted"
            aria-label={t("switchLanguage")}
          >
            <Globe className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="p-2 rounded-md hover:bg-muted"
            aria-label={t("switchTheme")}
          >
            {themeMounted && resolvedTheme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* 移动端侧边栏抽屉 */}
      {sidebarOpen && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 z-40 animate-in fade-in duration-200"
            onClick={closeSidebar}
          />
          <aside className="fixed left-0 top-0 bottom-0 z-50 w-72 border-r border-border bg-card shadow-2xl transform transition-transform duration-200 ease-out animate-in slide-in-from-left">
            <div className="h-14 border-b flex items-center justify-between px-4">
              <span className="font-semibold">{t("shopName")}</span>
              <button
                type="button"
                onClick={closeSidebar}
                className="p-2 rounded-md hover:bg-muted"
                aria-label={t("closeMenu")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="p-2 overflow-y-auto h-[calc(100vh-56px)]">
              {renderNavContent(closeSidebar)}
            </nav>
          </aside>
        </div>
      )}

      {/* PC 端固定侧边栏：纯 CSS hidden lg:block 保证首屏无水合位移 */}
      <aside className="fixed left-0 top-0 bottom-0 z-30 hidden w-64 border-r border-border bg-card lg:block">
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <span className="text-lg font-bold tracking-normal">{t("shopName")}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => router.push(pathname, { locale: locale === "zh" ? "en" : "zh" })}
              className="p-2 rounded-md hover:bg-muted"
              aria-label={t("switchLanguage")}
            >
              <Globe className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="p-2 rounded-md hover:bg-muted"
              aria-label={t("switchTheme")}
            >
              {themeMounted && resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="p-2 rounded-md hover:bg-muted flex items-center gap-2"
                aria-label={t("userMenu")}
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-medium text-xs">
                  {loading ? "..." : adminUser?.username?.charAt(0).toUpperCase() || "A"}
                </div>
              </button>
              {userMenuOpen &&
                renderUserMenuDropdown(
                  "absolute right-0 top-full mt-1 w-56 bg-card rounded-lg shadow-lg border border-border z-50 overflow-hidden"
                )}
            </div>
          </div>
        </div>
        <nav className="p-3 overflow-y-auto h-[calc(100vh-64px)]">
          {renderNavContent()}
        </nav>
      </aside>

      {/* 移动端用户下拉菜单 */}
      {userMenuOpen && (
        <div className="lg:hidden">
          {renderUserMenuDropdown(
            "fixed right-0 top-14 w-56 bg-card rounded-bl-lg shadow-lg border border-border z-50 overflow-hidden"
          )}
        </div>
      )}

      {/* 主内容区：统一承接背景与页面外边距，子页面不再重复包裹 min-h-screen bg-muted/50 p-6 */}
      <main className="min-h-screen bg-muted/30 pt-14 transition-[padding] duration-200 lg:pt-0 lg:pl-64">
        <div className="sticky top-0 z-30 hidden border-b border-border/80 bg-card/90 px-4 shadow-sm backdrop-blur-xl lg:block lg:px-6">
          <div className="flex items-center justify-between gap-4">
            <Breadcrumb />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t("search.placeholder")}</span>
              <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs text-muted-foreground bg-background rounded font-mono border border-border">
                <span className="text-[10px]">⌘</span>K
              </kbd>
            </button>
          </div>
        </div>

        {/* 页面标签栏 */}
        <PageTabs />

        <div className="p-4 lg:p-6">{children}</div>
      </main>

      {/* 全局搜索面板 */}
      <GlobalSearch />
    </div>
  )
}
