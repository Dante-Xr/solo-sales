/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：修复仪表盘底部双卡片在小屏/平板网格跨度过大导致的横向溢出，并支持头部换行。
 * 修改模型：Gemini
 */

"use client"

import { useMemo } from "react"
import { useCustom } from "@refinedev/core"
import { AlertCircle, DollarSign, Package, ShoppingCart, Users, RefreshCw } from "lucide-react"
import { useTranslations, useLocale } from "next-intl"
import { Link } from "@/i18n/navigation"
import { SalesChart } from "@/components/admin/charts/SalesChart"
import { TopProductsChart } from "@/components/admin/charts/TopProductsChart"
import { CategoryPieChart } from "@/components/admin/charts/CategoryPieChart"
import { ConversionFunnel } from "@/components/admin/charts/ConversionFunnel"
import { UserGrowthChart } from "@/components/admin/charts/UserGrowthChart"
import { KpiGrid } from "@/components/admin/KpiCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"

interface DashboardStats {
  totalRevenue: number
  revenueChange: number
  totalOrders: number
  ordersChange: number
  activeProducts: number
  productsChange: number
  activeUsers: number
  usersChange: number
}

interface RecentOrder {
  id: string
  customerName: string
  customerEmail: string
  totalAmount: number
  status: string
  createdAt: string
}

interface ChartDataPoint {
  date: string
  sales: number
  orders: number
  revenue: number
  conversionRate: number
  aov: number
  visitors: number
}

interface DashboardData {
  stats: DashboardStats
  recentOrders: RecentOrder[]
  chartData: ChartDataPoint[]
}

interface DashboardResponse {
  success?: boolean
  data?: DashboardData
  fromCache?: boolean
}

export default function AdminDashboard() {
  const t = useTranslations('admin')
  const locale = useLocale()
  const isZh = locale === "zh"

  const { query: { data: dashboardResponse, isLoading: loading, isError, refetch, isRefetching } } = useCustom({
    url: "/api/admin/dashboard",
    method: "get",
    queryOptions: {
      enabled: true,
    },
  })

  const dashboardData = useMemo<DashboardData | null>(() => {
    const result = dashboardResponse?.data as DashboardResponse | undefined
    // Dashboard API 采用统一响应壳，页面只在 success/data 同时存在时渲染真实数据。
    if (result?.success && result?.data) {
      return result.data
    }
    return null
  }, [dashboardResponse])

  const fromCache = useMemo(() => {
    const result = dashboardResponse?.data as DashboardResponse | undefined
    return result?.fromCache || false
  }, [dashboardResponse])

  const stats = dashboardData?.stats || {
    totalRevenue: 0, revenueChange: 0,
    totalOrders: 0, ordersChange: 0,
    activeProducts: 0, productsChange: 0,
    activeUsers: 0, usersChange: 0,
  }

  const recentOrders = dashboardData?.recentOrders || []
  const chartData = dashboardData?.chartData || []

  const handleRefresh = () => {
    refetch()
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(isZh ? "zh-CN" : "en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getOrderStatusBadge = (status: string) => {
    const config: Record<string, { className: string; label: string }> = {
      PENDING: { className: "bg-warning text-[#0c1022]", label: t('orderStatus.pending') || "待处理" },
      PAID: { className: "bg-info text-white dark:text-[#0c1022]", label: t('orderStatus.paid') || "已支付" },
      SHIPPED: { className: "bg-info text-white dark:text-[#0c1022]", label: t('orderStatus.shipped') || "已发货" },
      DELIVERED: { className: "bg-success text-white dark:text-[#0c1022]", label: t('orderStatus.delivered') || "已完成" },
      CANCELLED: { className: "bg-destructive text-white dark:text-[#0c1022]", label: t('orderStatus.cancelled') || "已取消" },
    }
    const { className, label } = config[status] || { className: "bg-muted text-muted-foreground", label: status }
    return (
      <span className={`${className} rounded-full px-2 py-0.5 text-xs`}>
        {label}
      </span>
    )
  }

  const getDeltaType = (change: number): "increase" | "decrease" | "unchanged" => {
    if (change > 0) return "increase"
    if (change < 0) return "decrease"
    return "unchanged"
  }

  const kpiCards = [
    {
      title: t("totalRevenue"),
      value: loading ? "..." : formatCurrency(stats.totalRevenue),
      delta: `${stats.revenueChange > 0 ? "+" : ""}${stats.revenueChange}%`,
      deltaType: getDeltaType(stats.revenueChange) as "increase" | "decrease" | "unchanged",
      icon: DollarSign,
    },
    {
      title: t("totalOrders"),
      value: loading ? "..." : String(stats.totalOrders),
      delta: `${stats.ordersChange > 0 ? "+" : ""}${stats.ordersChange}%`,
      deltaType: getDeltaType(stats.ordersChange) as "increase" | "decrease" | "unchanged",
      icon: ShoppingCart,
    },
    {
      title: t("activeProducts"),
      value: loading ? "..." : String(stats.activeProducts),
      delta: `+${stats.productsChange}`,
      deltaType: getDeltaType(stats.productsChange) as "increase" | "decrease" | "unchanged",
      icon: Package,
    },
    {
      title: t("activeUsers"),
      value: loading ? "..." : String(stats.activeUsers),
      delta: `+${stats.usersChange}`,
      deltaType: getDeltaType(stats.usersChange) as "increase" | "decrease" | "unchanged",
      icon: Users,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("dashboard")}
        badge={
          fromCache ? (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
              {isZh ? "缓存" : "Cached"}
            </span>
          ) : undefined
        }
        actions={
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefetching}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefetching ? "animate-spin" : ""}`} />
            {isRefetching ? t('updating') : t('refreshData') || (isZh ? "刷新数据" : "Refresh")}
          </Button>
        }
      />

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isZh ? "控制台统计数据加载失败，当前可能未显示最新指标" : "Failed to load dashboard metrics"}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            {isZh ? "重试" : "Retry"}
          </Button>
        </div>
      )}

      <KpiGrid cards={kpiCards} />

      <SalesChart loading={loading} data={chartData} />

      <div className="grid gap-4 md:grid-cols-2">
        <TopProductsChart loading={loading} />
        <CategoryPieChart loading={loading} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ConversionFunnel loading={loading} />
        <UserGrowthChart loading={loading} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-1 md:col-span-2 lg:col-span-4">
          <CardHeader>
            <CardTitle>{t("recentOrders")}</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                      <div className="h-3 w-32 bg-muted animate-pulse rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {order.customerName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{order.customerName}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {order.customerEmail || formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="ml-auto flex flex-col items-end gap-1">
                      <span className="font-medium text-sm">
                        {formatCurrency(order.totalAmount)}
                      </span>
                      {getOrderStatusBadge(order.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2 lg:col-span-3">
          <CardHeader>
            <CardTitle>{isZh ? "快速入口" : "Quick Access"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {/* 使用 Next Link 保持客户端路由能力，避免后台快速入口触发整页刷新。 */}
              <Link href="/admin/products" className="inline-flex flex-col items-center justify-center gap-2 h-auto py-4 rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground text-sm font-medium transition-colors">
                <Package className="h-6 w-6" />
                <span className="text-xs">{t("productManagement")}</span>
              </Link>
              <Link href="/admin/orders" className="inline-flex flex-col items-center justify-center gap-2 h-auto py-4 rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground text-sm font-medium transition-colors">
                <ShoppingCart className="h-6 w-6" />
                <span className="text-xs">{t("orderManagement")}</span>
              </Link>
              <Link href="/admin/customers" className="inline-flex flex-col items-center justify-center gap-2 h-auto py-4 rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground text-sm font-medium transition-colors">
                <Users className="h-6 w-6" />
                <span className="text-xs">{t("customers.pageTitle")}</span>
              </Link>
              <Link href="/admin/settings" className="inline-flex flex-col items-center justify-center gap-2 h-auto py-4 rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground text-sm font-medium transition-colors">
                <DollarSign className="h-6 w-6" />
                <span className="text-xs">{t("settings")}</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
