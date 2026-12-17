/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：优化客户列表页头与列表卡片移动端纵向自适应，避免邮箱与统计信息在窄屏下挤压溢出。
 * 修改模型：Gemini
 */

"use client"

import { useState, useMemo } from "react"
import { useList } from "@refinedev/core"
import {
  Users,
  Search,
  ChevronRight,
  Mail,
  ShoppingBag,
  Calendar,
  AlertCircle,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useTranslations, useLocale } from "next-intl"
import { AdminTableState } from "@/components/admin/AdminTableState"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { unwrapListData } from "@/lib/refine-data-provider"

interface Customer {
  id: string
  name: string | null
  email: string | null
  image: string | null
  role: "USER" | "ADMIN"
  createdAt: string
  _count: {
    orders: number
  }
}

interface CustomerDetail extends Customer {
  orders: Array<{
    id: string
    totalAmount: number
    status: string
    createdAt: string
  }>
}

export default function CustomersPage() {
  const t = useTranslations('admin.customers')
  const locale = useLocale()

  const [searchKeyword, setSearchKeyword] = useState("")
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDetail | null>(null)
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)

  const { query: { data: customersData, isLoading: loading, isError, refetch } } = useList({
    resource: "customers",
    pagination: { currentPage: 1, pageSize: 100 },
    filters: [
      ...(searchKeyword ? [{ field: "keyword", operator: "eq" as const, value: searchKeyword }] : []),
    ],
  })

  const customers = useMemo<Customer[]>(
    () => unwrapListData<Customer>(customersData?.data),
    [customersData]
  )

  const handleSearch = () => {
    refetch()
  }

  const handleViewDetail = async (id: string) => {
    setActiveCustomerId(id)
    setSelectedCustomer(null)
    setDetailError(null)
    setDetailLoading(true)
    setDetailDialogOpen(true)

    try {
      const response = await fetch(`/api/customers/${id}`)
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const result = await response.json()

      if (result.success && result.data) {
        setSelectedCustomer(result.data)
      } else {
        throw new Error(result.error || "Failed to load customer detail")
      }
    } catch (error: unknown) {
      console.error("获取客户详情失败:", error)
      const message = locale === "zh" ? "加载客户详情失败，请重试" : "Failed to load customer details"
      setDetailError(message)
      toast.error(message)
    } finally {
      setDetailLoading(false)
    }
  }

  // 格式化日期
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(locale === "zh" ? "zh-CN" : "en-US")
  }

  // 获取订单状态标签
  const getOrderStatusBadge = (status: string) => {
    const config: Record<string, { className: string; key: string }> = {
      PENDING: { className: "bg-warning text-[#0c1022]", key: 'orderStatus.pending' },
      PAID: { className: "bg-info text-white dark:text-[#0c1022]", key: 'orderStatus.paid' },
      SHIPPED: { className: "bg-info text-white dark:text-[#0c1022]", key: 'orderStatus.shipped' },
      DELIVERED: { className: "bg-success text-white dark:text-[#0c1022]", key: 'orderStatus.delivered' },
      CANCELLED: { className: "bg-destructive text-white dark:text-[#0c1022]", key: 'orderStatus.cancelled' },
    }
    const { className, key } = config[status] || { className: "bg-muted text-muted-foreground", key: status }
    return <Badge className={className}>{t(key)}</Badge>
  }

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-6">
        <AdminPageHeader
          icon={Users}
          title={t('pageTitle')}
          actions={
            <span className="text-sm text-muted-foreground">
              {t('totalCustomers', { count: customers.length })}
            </span>
          }
        />

        {/* 搜索框 */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t('searchPlaceholder')}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* 客户列表 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('customerList')}</CardTitle>
          </CardHeader>
          <CardContent>
            <AdminTableState
              loading={loading}
              error={isError}
              isEmpty={customers.length === 0}
              emptyMessage={t('noData')}
              onRetry={() => void refetch()}
            >
              <div className="space-y-4">
                {customers.map((customer) => (
                  <div
                    key={customer.id}
                    className="flex flex-col gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50 cursor-pointer sm:flex-row sm:items-center sm:justify-between"
                    onClick={() => handleViewDetail(customer.id)}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      {/* 头像 */}
                      <div className="w-12 h-12 shrink-0 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                        {customer.image ? (
                          <img
                            src={customer.image}
                            alt={customer.name || "Avatar"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Users className="w-6 h-6 text-muted-foreground" />
                        )}
                      </div>

                      {/* 信息 */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-medium">
                            {customer.name || t('noName')}
                          </span>
                          {customer.role === "ADMIN" && (
                            <Badge variant="outline">{t('admin')}</Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          {customer.email && (
                            <span className="flex items-center gap-1 break-all">
                              <Mail className="w-3 h-3 shrink-0" />
                              {customer.email}
                            </span>
                          )}
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            <ShoppingBag className="w-3 h-3 shrink-0" />
                            {customer._count.orders} {t('orders')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="sm:text-right">
                        <div className="text-sm text-muted-foreground">
                          {t('joined')}
                        </div>
                        <div className="text-sm">{formatDate(customer.createdAt)}</div>
                      </div>
                      <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground" />
                    </div>
                  </div>
                ))}
              </div>
            </AdminTableState>
          </CardContent>
        </Card>
      </div>

      {/* 客户详情 Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t('customerDetails')}
            </DialogTitle>
          </DialogHeader>

          {detailLoading ? (
            <div className="py-8 text-center text-muted-foreground">
              {t('loading')}
            </div>
          ) : detailError ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
              <p className="text-sm text-destructive">{detailError}</p>
              {activeCustomerId && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => void handleViewDetail(activeCustomerId)}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  {locale === "zh" ? "重试" : "Retry"}
                </Button>
              )}
            </div>
          ) : selectedCustomer ? (
            <div className="space-y-6 py-4">
              {/* 基本信息 */}
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                  {selectedCustomer.image ? (
                    <img
                      src={selectedCustomer.image}
                      alt={selectedCustomer.name || "Avatar"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Users className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl font-bold">
                      {selectedCustomer.name || t('noName')}
                    </span>
                    {selectedCustomer.role === "ADMIN" && (
                      <Badge variant="outline">{t('admin')}</Badge>
                    )}
                  </div>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {selectedCustomer.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        {selectedCustomer.email}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {t('joined')} {formatDate(selectedCustomer.createdAt)}
                    </div>
                  </div>
                </div>
              </div>

              {/* 订单统计 */}
              <div className="grid grid-cols-4 gap-4">
                <div className="p-4 bg-muted rounded-lg text-center">
                  <div className="text-2xl font-bold">
                    {selectedCustomer._count.orders}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {t('totalOrders')}
                  </div>
                </div>
                <div className="rounded-lg bg-success/10 p-4 text-center">
                  <div className="text-2xl font-bold text-success">
                    {selectedCustomer.orders.filter((o) => o.status === "DELIVERED").length}
                  </div>
                  <div className="text-sm text-success">
                    {t('completed')}
                  </div>
                </div>
                <div className="rounded-lg bg-warning/10 p-4 text-center">
                  <div className="text-2xl font-bold text-warning">
                    {selectedCustomer.orders.filter((o) => o.status === "PENDING" || o.status === "PAID").length}
                  </div>
                  <div className="text-sm text-warning">
                    {t('processing')}
                  </div>
                </div>
                <div className="rounded-lg bg-destructive/10 p-4 text-center">
                  <div className="text-2xl font-bold text-destructive">
                    {selectedCustomer.orders.filter((o) => o.status === "CANCELLED").length}
                  </div>
                  <div className="text-sm text-destructive">
                    {t('cancelled')}
                  </div>
                </div>
              </div>

              {/* 订单列表 */}
              <div>
                <h3 className="font-medium mb-3">{t('recentOrders')}</h3>
                {selectedCustomer.orders.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    {t('noOrders')}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomer.orders.slice(0, 5).map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div>
                          <div className="font-medium text-sm">{order.id}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(order.createdAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold">${order.totalAmount.toFixed(2)}</span>
                          {getOrderStatusBadge(order.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
