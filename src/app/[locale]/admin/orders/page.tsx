/**
 * 修改时间：2026-12-15 12:00:00 +08:00
 * 修改内容：升级订单管理页，新增搜索、状态筛选 Tabs、分页、订单详情 Sheet 抽屉、shadcn Select 状态切换、取消二次确认与 Toast 反馈。
 * 修改模型：Gemini
 */

"use client"

import { useMemo, useState } from "react"
import { useList } from "@refinedev/core"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AdminTableState } from "@/components/admin/AdminTableState"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { unwrapListData } from "@/lib/refine-data-provider"
import { Eye, Loader2, MapPin, Package, RefreshCw, Search, Truck, User } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

interface OrderItem {
  id: string
  quantity: number
  price: number | string
  product?: {
    name: string
  } | null
}

interface Order {
  id: string
  totalAmount: number | string
  status: string
  createdAt: string
  shippingAddress?: string
  trackingNumber?: string
  contactInfo?: {
    name?: string
    phone?: string
    email?: string
  }
  items: OrderItem[]
}

const STATUS_OPTIONS = ["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"] as const
const PAGE_SIZE = 10

export default function AdminOrdersPage() {
  const t = useTranslations("admin")
  const ordersT = useTranslations("orders")
  const commonT = useTranslations("common")
  const locale = useLocale()
  const isZh = locale === "zh"

  const [searchKeyword, setSearchKeyword] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [currentPage, setCurrentPage] = useState(1)

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [detailOrder, setDetailOrder] = useState<Order | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null)

  const [trackingNumber, setTrackingNumber] = useState("")
  const [updating, setUpdating] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)

  const {
    query: { data: ordersData, isLoading: loading, isError, refetch },
  } = useList({
    resource: "orders",
    pagination: {
      currentPage: 1,
      pageSize: 100,
    },
  })

  const orders = useMemo<Order[]>(
    () => unwrapListData<Order>(ordersData?.data),
    [ordersData]
  )

  const statusMeta: Record<string, { label: string; badgeClass: string }> = {
    PENDING: { label: ordersT("pending"), badgeClass: "bg-warning/15 text-warning border-warning/30" },
    PAID: { label: ordersT("paid"), badgeClass: "bg-info/15 text-info border-info/30" },
    SHIPPED: { label: ordersT("shipped"), badgeClass: "bg-primary/15 text-primary border-primary/30" },
    DELIVERED: { label: ordersT("delivered"), badgeClass: "bg-success/15 text-success border-success/30" },
    CANCELLED: { label: ordersT("cancelled"), badgeClass: "bg-destructive/15 text-destructive border-destructive/30" },
  }

  // 按状态统计数量供 Tabs 展示
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length }
    for (const status of STATUS_OPTIONS) {
      counts[status] = 0
    }
    for (const order of orders) {
      counts[order.status] = (counts[order.status] || 0) + 1
    }
    return counts
  }, [orders])

  // 搜索与状态过滤
  const filteredOrders = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase()
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false
      if (!keyword) return true
      return (
        order.id.toLowerCase().includes(keyword) ||
        (order.contactInfo?.name || "").toLowerCase().includes(keyword) ||
        (order.contactInfo?.phone || "").toLowerCase().includes(keyword) ||
        (order.contactInfo?.email || "").toLowerCase().includes(keyword) ||
        (order.trackingNumber || "").toLowerCase().includes(keyword)
      )
    })
  }, [orders, statusFilter, searchKeyword])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const pagedOrders = useMemo(
    () => filteredOrders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredOrders, safePage]
  )

  const executeStatusChange = async (orderId: string, newStatus: string) => {
    setUpdatingOrderId(orderId)
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          status: newStatus,
        }),
      })
      const result = await res.json().catch(() => ({}))
      if (!res.ok || !result.success) {
        throw new Error(result.error?.message || result.error || "Status update failed")
      }
      toast.success(isZh ? "订单状态已更新" : "Order status updated")
      setCancelTarget(null)
      void refetch()
    } catch (error: unknown) {
      console.error(t("updateStatusFailed"), error)
      toast.error(isZh ? "更新订单状态失败，请重试" : "Failed to update order status")
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const handleStatusSelect = (order: Order, newStatus: string | null) => {
    if (!newStatus || newStatus === order.status) return
    if (newStatus === "CANCELLED") {
      setCancelTarget(order)
      return
    }
    void executeStatusChange(order.id, newStatus)
  }

  const handleUpdateTracking = async () => {
    if (!selectedOrder) return
    const trimmed = trackingNumber.trim()
    if (!trimmed) return

    setUpdating(true)
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          trackingNumber: trimmed,
          status: "SHIPPED",
        }),
      })
      const result = await res.json().catch(() => ({}))
      if (!res.ok || !result.success) {
        throw new Error(result.error?.message || result.error || "Update failed")
      }

      toast.success(isZh ? "物流单号已更新并标记为已发货" : "Tracking number updated")
      setSelectedOrder(null)
      void refetch()
    } catch (error: unknown) {
      console.error(t("updateFailed"), error)
      toast.error(isZh ? "更新物流信息失败，请重试" : "Failed to update tracking number")
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={t("orderManagement")}
        actions={
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {isZh ? "刷新订单" : "Refresh"}
          </Button>
        }
      />

      {/* 搜索与状态筛选栏 */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchKeyword}
              onChange={(event) => {
                setSearchKeyword(event.target.value)
                setCurrentPage(1)
              }}
              placeholder={
                isZh
                  ? "搜索订单号、客户姓名、手机号或物流单号..."
                  : "Search order ID, customer name, phone, or tracking..."
              }
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label={ordersT("status")}>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "ALL"}
              onClick={() => {
                setStatusFilter("ALL")
                setCurrentPage(1)
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === "ALL"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              {isZh ? "全部" : "All"} ({statusCounts.ALL})
            </button>
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={statusFilter === status}
                onClick={() => {
                  setStatusFilter(status)
                  setCurrentPage(1)
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  statusFilter === status
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                {statusMeta[status]?.label || status} ({statusCounts[status] || 0})
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">
            {t("allOrders")}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({filteredOrders.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AdminTableState
            loading={loading}
            error={isError}
            isEmpty={filteredOrders.length === 0}
            emptyMessage={
              searchKeyword || statusFilter !== "ALL"
                ? isZh
                  ? "未找到匹配的订单，请调整搜索条件或状态筛选"
                  : "No matching orders found"
                : isZh
                  ? "暂无订单记录"
                  : "No orders yet"
            }
            emptyAction={
              (searchKeyword || statusFilter !== "ALL") ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchKeyword("")
                    setStatusFilter("ALL")
                    setCurrentPage(1)
                  }}
                >
                  {isZh ? "重置筛选" : "Reset Filters"}
                </Button>
              ) : undefined
            }
            onRetry={() => void refetch()}
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("orderId")}</TableHead>
                    <TableHead>{t("customer")}</TableHead>
                    <TableHead>{t("amount")}</TableHead>
                    <TableHead>{ordersT("status")}</TableHead>
                    <TableHead>{t("tracking")}</TableHead>
                    <TableHead className="text-right">{commonT("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-sm">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(order)}
                          className="text-primary hover:underline"
                          title={order.id}
                        >
                          {order.id.slice(0, 8)}...
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p className="font-medium">{order.contactInfo?.name || commonT("guest")}</p>
                          <p className="text-xs text-muted-foreground">{order.contactInfo?.phone || "-"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold tabular-nums text-price">
                        ${Number(order.totalAmount).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={order.status}
                          onValueChange={(value) => handleStatusSelect(order, value)}
                          disabled={updatingOrderId === order.id}
                        >
                          <SelectTrigger size="sm" className="w-[116px]" aria-label={ordersT("status")}>
                            <SelectValue>{statusMeta[order.status]?.label || order.status}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((status) => (
                              <SelectItem key={status} value={status}>
                                {statusMeta[status]?.label || status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {order.trackingNumber ? (
                          <span className="font-mono text-sm">{order.trackingNumber}</span>
                        ) : (
                          <span className="text-sm text-muted-foreground">{commonT("none")}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailOrder(order)}
                            aria-label={isZh ? "查看订单详情" : "View order details"}
                          >
                            <Eye className="mr-1 h-4 w-4" />
                            {isZh ? "详情" : "Details"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedOrder(order)
                              setTrackingNumber(order.trackingNumber || "")
                            }}
                          >
                            <Truck className="mr-1 h-4 w-4" />
                            {order.trackingNumber ? t("update") : t("add")}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <span className="text-xs text-muted-foreground">
                  {isZh
                    ? `第 ${safePage} / ${totalPages} 页`
                    : `Page ${safePage} of ${totalPages}`}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  >
                    {isZh ? "上一页" : "Previous"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  >
                    {isZh ? "下一页" : "Next"}
                  </Button>
                </div>
              </div>
            )}
          </AdminTableState>
        </CardContent>
      </Card>

      {/* 右侧订单详情 Sheet 抽屉 */}
      <Sheet open={Boolean(detailOrder)} onOpenChange={(open) => { if (!open) setDetailOrder(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{ordersT("orderDetails")}</SheetTitle>
            <SheetDescription className="font-mono text-xs">
              {detailOrder?.id}
            </SheetDescription>
          </SheetHeader>
          {detailOrder && (
            <div className="space-y-5 px-4 pb-6">
              <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                <div>
                  <p className="text-xs text-muted-foreground">{ordersT("createdAt")}</p>
                  <p className="text-sm font-medium">
                    {new Date(detailOrder.createdAt).toLocaleString(isZh ? "zh-CN" : "en-US")}
                  </p>
                </div>
                <Badge variant="outline" className={statusMeta[detailOrder.status]?.badgeClass}>
                  {statusMeta[detailOrder.status]?.label || detailOrder.status}
                </Badge>
              </div>

              <div className="space-y-2 rounded-lg border p-3.5 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>{ordersT("contact")}</span>
                </div>
                <p>
                  <span className="text-muted-foreground">{t("customer")}：</span>
                  {detailOrder.contactInfo?.name || commonT("guest")}
                </p>
                <p>
                  <span className="text-muted-foreground">{t("phoneNumber")}：</span>
                  {detailOrder.contactInfo?.phone || "-"}
                </p>
                {detailOrder.contactInfo?.email && (
                  <p>
                    <span className="text-muted-foreground">{t("email")}：</span>
                    {detailOrder.contactInfo.email}
                  </p>
                )}
                <div className="flex items-start gap-1.5 pt-1">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>{detailOrder.shippingAddress || "-"}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span>{ordersT("items")} ({detailOrder.items?.length || 0})</span>
                </div>
                {detailOrder.items && detailOrder.items.length > 0 ? (
                  <div className="divide-y rounded-lg border">
                    {detailOrder.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 text-sm">
                        <div className="min-w-0 flex-1 pr-3">
                          <p className="truncate font-medium">
                            {item.product?.name || "-"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ${Number(item.price).toFixed(2)} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums">
                          ${(Number(item.price) * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{commonT("none")}</p>
                )}
              </div>

              <div className="flex items-center justify-between border-t pt-3">
                <span className="font-semibold">{commonT("total")}</span>
                <span className="text-xl font-bold tabular-nums text-price">
                  ${Number(detailOrder.totalAmount).toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 更新物流单号弹窗 */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => { if (!open) setSelectedOrder(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("enterTrackingInfo")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedOrder && (
              <>
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-sm text-muted-foreground">{t("orderId")}</p>
                  <p className="font-mono text-sm">{selectedOrder.id}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tracking">{t("trackingNumber")}</Label>
                  <Input
                    id="tracking"
                    placeholder={t("enterTrackingNumber")}
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("autoUpdateToShipped")}
                </p>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedOrder(null)} disabled={updating}>
              {commonT("cancel")}
            </Button>
            <Button onClick={() => void handleUpdateTracking()} disabled={updating || !trackingNumber.trim()}>
              {updating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("updating")}
                </>
              ) : (
                commonT("confirm")
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 取消订单二次确认弹窗 */}
      <Dialog open={Boolean(cancelTarget)} onOpenChange={(open) => { if (!open) setCancelTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isZh ? "确认取消订单" : "Confirm Cancel Order"}</DialogTitle>
            <DialogDescription>
              {isZh
                ? `确定要将订单 ${cancelTarget?.id.slice(0, 8)}... 标记为已取消吗？此操作将影响客户履约状态。`
                : `Are you sure you want to cancel order ${cancelTarget?.id.slice(0, 8)}...?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelTarget(null)}
              disabled={Boolean(updatingOrderId)}
            >
              {commonT("cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={!cancelTarget || Boolean(updatingOrderId)}
              onClick={() => cancelTarget && void executeStatusChange(cancelTarget.id, "CANCELLED")}
            >
              {updatingOrderId && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {commonT("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
