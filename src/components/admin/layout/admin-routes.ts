/**
 * 修改时间：2026-12-15 15:05:00 +08:00
 * 修改内容：为后台路由注册表补充 RBAC 权限与角色要求，并导出菜单与全局搜索统一的权限过滤函数。
 * 修改模型：Gemini
 */

import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  Package,
  BookOpen,
  Users,
  ShoppingCart,
  Upload,
  MessageSquare,
  Settings,
  UserCog,
  Shield,
  Key,
  ReceiptText,
  ShieldAlert,
  UserCircle,
} from "lucide-react"
import type { SearchResult } from "@/stores/useAdminUIStore"

export interface AdminRouteConfig {
  /** 不含 locale 前缀的标准路径 */
  href: string
  /** admin 命名空间下的国际化 key */
  label: string
  /** 侧边栏图标 */
  icon: LucideIcon
  /** 所属导航分组：main 主菜单 | system 系统管理 | hidden 隐藏但合法的子页面 */
  group: "main" | "system" | "hidden"
  /** 标签页唯一 ID */
  tabId: string
  /** 访问该菜单所需的权限标识（对照 seed-admin.ts） */
  requiredPermission?: string
  /** 访问该菜单所需的特定角色标识（例如 super_admin） */
  requiredRole?: string
}

export interface AdminAccessContext {
  /** 当前管理员拥有的权限列表 */
  permissions?: string[]
  /** 当前管理员角色标识 */
  roleName?: string | null
  /** 权限上下文是否已初始化完成；false 时仅显示无权限要求的公共入口，避免高权菜单闪烁 */
  isLoaded?: boolean
}

/**
 * 后台全部路由单一事实源
 * @description 统一驱动侧边栏菜单、面包屑、多标签页与全局搜索，避免新增页面遗漏入口
 */
export const ADMIN_ROUTES: AdminRouteConfig[] = [
  { href: "/admin", label: "dashboard", icon: LayoutDashboard, group: "main", tabId: "admin", requiredPermission: "dashboard.view" },
  { href: "/admin/products", label: "products.pageTitle", icon: Package, group: "main", tabId: "admin-products", requiredPermission: "products.view" },
  { href: "/admin/knowledge", label: "knowledge.pageTitle", icon: BookOpen, group: "main", tabId: "admin-knowledge", requiredPermission: "knowledge.view" },
  { href: "/admin/customers", label: "customers.pageTitle", icon: Users, group: "main", tabId: "admin-customers", requiredPermission: "customers.view" },
  { href: "/admin/orders", label: "orders", icon: ShoppingCart, group: "main", tabId: "admin-orders", requiredPermission: "orders.view" },
  { href: "/admin/payment/proof", label: "paymentProof", icon: ReceiptText, group: "main", tabId: "admin-payment-proof", requiredPermission: "orders.view" },
  { href: "/admin/import", label: "import", icon: Upload, group: "main", tabId: "admin-import", requiredPermission: "import.view" },
  { href: "/admin/chat", label: "chat", icon: MessageSquare, group: "main", tabId: "admin-chat", requiredPermission: "chat.view" },
  { href: "/admin/settings", label: "settings", icon: Settings, group: "main", tabId: "admin-settings", requiredPermission: "settings.view" },
  { href: "/admin/users", label: "userManagement", icon: UserCog, group: "system", tabId: "admin-users", requiredPermission: "users.view" },
  { href: "/admin/roles", label: "roleManagement", icon: Shield, group: "system", tabId: "admin-roles", requiredPermission: "roles.view" },
  { href: "/admin/permissions", label: "permissionManagement", icon: Key, group: "system", tabId: "admin-permissions", requiredPermission: "permissions.view" },
  { href: "/admin/security/recovery-audit", label: "recoveryAudit", icon: ShieldAlert, group: "system", tabId: "admin-security-recovery-audit", requiredRole: "super_admin" },
  { href: "/admin/profile", label: "profileLabel", icon: UserCircle, group: "hidden", tabId: "admin-profile" },
]

export const ADMIN_NAV_ITEMS = ADMIN_ROUTES.filter((route) => route.group === "main")
export const ADMIN_SYSTEM_ITEMS = ADMIN_ROUTES.filter((route) => route.group === "system")

export const ADMIN_SEARCH_PAGES: SearchResult[] = ADMIN_ROUTES.map((route) => ({
  id: `page-${route.tabId}`,
  type: "page",
  title: route.label,
  subtitle: route.href,
  href: route.href,
}))

/**
 * 判断当前管理员是否可访问指定后台路由（用于导航菜单与全局搜索裁剪）
 * @description 未传入 access 时保留全部路由（兼容无权限上下文的静态渲染与单元测试）
 */
export function canAccessAdminRoute(
  route: AdminRouteConfig,
  access?: AdminAccessContext | null
): boolean {
  if (!access) return true
  if (access.isLoaded === false) {
    return !route.requiredPermission && !route.requiredRole
  }

  const permissions = access.permissions ?? []
  const roleName = access.roleName ?? null
  const isSuperAdmin = roleName === "super_admin" || permissions.includes("*")

  if (route.requiredRole && roleName !== route.requiredRole) {
    return false
  }
  if (route.requiredPermission && !isSuperAdmin && !permissions.includes(route.requiredPermission)) {
    return false
  }
  return true
}

/** 根据当前管理员权限筛选可访问的后台路由列表 */
export function filterAdminRoutes(
  routes: AdminRouteConfig[],
  access?: AdminAccessContext | null
): AdminRouteConfig[] {
  return routes.filter((route) => canAccessAdminRoute(route, access))
}

/** 去除路径开头的 /zh 或 /en 语言前缀，统一得到 /admin/... 格式 */
export function stripLocalePrefix(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, "") || "/"
  const stripped = normalized.replace(/^\/(?:zh|en)(?=\/|$)/, "")
  return stripped || "/"
}

/** 根据当前路由按最长前缀匹配已注册的后台路由配置 */
export function matchAdminRoute(pathname: string): AdminRouteConfig | undefined {
  const cleanPath = stripLocalePrefix(pathname)
  const exact = ADMIN_ROUTES.find((route) => route.href === cleanPath)
  if (exact) return exact

  // 按路径长度降序匹配，确保 /admin/payment/proof 优先于 /admin
  const sorted = [...ADMIN_ROUTES].sort((a, b) => b.href.length - a.href.length)
  return sorted.find(
    (route) => route.href !== "/admin" && cleanPath.startsWith(`${route.href}/`)
  )
}

/** 根据当前路径生成标签页配置 */
export function getAdminTabFromPath(pathname: string): { id: string; href: string; label: string } {
  const cleanPath = stripLocalePrefix(pathname)
  const matched = matchAdminRoute(cleanPath)
  if (matched) {
    return {
      id: matched.tabId,
      href: cleanPath,
      label: matched.label,
    }
  }
  return {
    id: "dashboard",
    href: "/admin",
    label: "dashboard",
  }
}

export interface AdminBreadcrumbItem {
  href: string
  label: string
  /** 为 true 时需通过 next-intl 的 admin 命名空间翻译；否则直接显示原文 */
  isTranslationKey: boolean
}

/** 根据当前路径生成安全的面包屑列表，避免未注册中间路径触发 i18n 缺失报错 */
export function buildAdminBreadcrumbs(pathname: string): AdminBreadcrumbItem[] {
  const cleanPath = stripLocalePrefix(pathname)
  if (cleanPath === "/admin" || !cleanPath.startsWith("/admin")) {
    return [{ href: "/admin", label: "dashboard", isTranslationKey: true }]
  }

  const matched = matchAdminRoute(cleanPath)
  const items: AdminBreadcrumbItem[] = [
    { href: "/admin", label: "dashboard", isTranslationKey: true },
  ]

  if (matched && matched.href !== "/admin") {
    items.push({
      href: matched.href,
      label: matched.label,
      isTranslationKey: true,
    })

    if (cleanPath.length > matched.href.length) {
      const rest = cleanPath.slice(matched.href.length + 1)
      items.push({
        href: cleanPath,
        label: rest,
        isTranslationKey: false,
      })
    }
    return items
  }

  const fallbackSegment = cleanPath.replace(/^\/admin\/?/, "")
  if (fallbackSegment) {
    items.push({
      href: cleanPath,
      label: fallbackSegment,
      isTranslationKey: false,
    })
  }
  return items
}
