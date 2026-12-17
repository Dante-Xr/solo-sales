/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：消除商品列表/骨架屏首屏 isMobile 水合闪烁，改为纯 CSS 断点切换，并优化页头、筛选与批量工具栏窄屏换行。
 * 修改模型：Gemini
 */

"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import {
  Plus,
  Search,
  Package,
  ImageIcon,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Percent,
  AlertCircle,
  RefreshCw,
} from "lucide-react"
import { useList } from "@refinedev/core"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet"
import { BatchActionBar } from "@/components/admin/BatchActionBar"
import { useTranslations, useLocale } from "next-intl"
import { MobileProductCard } from "@/components/admin/MobileProductCard"
import { QuickEditCell } from "@/components/admin/products/QuickEditCell"
import { StockAdjuster } from "@/components/admin/products/StockAdjuster"
import { BatchDiscountModal } from "@/components/admin/products/BatchDiscountModal"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { unwrapListData } from "@/lib/refine-data-provider"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

// ============================================
// 类型定义
// ============================================

/** 商品数据 */
interface Product {
  id: string
  name: string
  description: string
  price: number
  stock: number
  images: string[]
  sku: string | null
  isPublished: boolean
  category: { id: string; name: string } | null
  createdAt: string
  updatedAt: string
  _count?: { orderItems: number }
}

/** 分类数据 */
interface Category {
  id: string
  name: string
  description: string | null
  parentId: string | null
  order: number
  _count?: { products: number }
}

/** 商品表单数据 */
interface ProductFormData {
  name: string
  description: string
  price: string
  stock: string
  images: string
  sku: string
  categoryId: string
  isPublished: boolean
}

/** 折扣类型 */
type DiscountType = "percentage" | "fixed" | "override"

interface PaginationState {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

// ============================================
// 默认表单数据
// ============================================

const DEFAULT_FORM_DATA: ProductFormData = {
  name: "",
  description: "",
  price: "",
  stock: "0",
  images: "",
  sku: "",
  categoryId: "",
  isPublished: true,
}

// ============================================
// 主组件
// ============================================

export default function ProductsPage() {
  const adminT = useTranslations('admin')
  const locale = useLocale()
  const isZh = locale === "zh"

  const [searchKeyword, setSearchKeyword] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("")
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pageSize: 10, total: 0, totalPages: 0 })

  const { query: { data: productListData, isLoading: loading, isError, refetch } } = useList({
    resource: "products",
    pagination: {
      currentPage: pagination.page,
      pageSize: pagination.pageSize,
    },
    filters: [
      ...(searchKeyword ? [{ field: "keyword", operator: "eq" as const, value: searchKeyword }] : []),
      ...(selectedCategory ? [{ field: "category", operator: "eq" as const, value: selectedCategory }] : []),
    ],
    queryOptions: {
      enabled: true,
    },
  })

  const { query: { data: categoryData } } = useList({
    resource: "categories",
    pagination: { currentPage: 1, pageSize: 100 },
    queryOptions: {
      enabled: true,
    },
  })

  const productList = useMemo<Product[]>(
    () => unwrapListData<Product>(productListData?.data),
    [productListData]
  )

  const categories = useMemo<Category[]>(
    () => unwrapListData<Category>(categoryData?.data),
    [categoryData]
  )

  useEffect(() => {
    if (productListData?.total === undefined) return

    setPagination((current) => {
      const total = productListData.total
      const totalPages = Math.ceil(total / current.pageSize)
      return current.total === total && current.totalPages === totalPages
        ? current
        : { ...current, total, totalPages }
    })
  }, [productListData])

  // 批量选择状态
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())
  const [batchDialogOpen, setBatchDialogOpen] = useState(false)
  const [batchAction, setBatchAction] = useState<"publish" | "unpublish" | "delete" | "discount" | null>(null)

  // Dialog 状态
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [formData, setFormData] = useState<ProductFormData>(DEFAULT_FORM_DATA)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null)
  const [saving, setSaving] = useState(false)

  // 验证错误状态
  const [errors, setErrors] = useState<Record<string, string>>({})

  // 移动端检测
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }))
    refetch()
  }

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = isZh ? "请输入商品名称" : "Product name is required"
    }
    if (!formData.description.trim()) {
      newErrors.description = isZh ? "请输入商品描述" : "Product description is required"
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = isZh ? "请输入有效的价格" : "Please enter a valid price"
    }
    if (formData.stock && (isNaN(parseInt(formData.stock)) || parseInt(formData.stock) < 0)) {
      newErrors.stock = isZh ? "请输入有效的库存" : "Please enter a valid stock"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // 打开编辑 Dialog
  const handleOpenEdit = (product?: Product) => {
    if (product) {
      setEditingProduct(product)
      setFormData({
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        stock: product.stock.toString(),
        images: product.images?.join(", ") || "",
        sku: product.sku || "",
        categoryId: product.category?.id || "",
        isPublished: product.isPublished,
      })
    } else {
      setEditingProduct(null)
      setFormData(DEFAULT_FORM_DATA)
    }
    setErrors({})
    setEditDialogOpen(true)
  }

  // 保存商品（创建或更新）
  const handleSave = async () => {
    if (!validateForm()) return

    setSaving(true)
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        stock: formData.stock ? parseInt(formData.stock) : 0,
        images: formData.images ? formData.images.split(",").map(s => s.trim()).filter(Boolean) : [],
        sku: formData.sku.trim() || null,
        categoryId: formData.categoryId || null,
        isPublished: formData.isPublished,
      }

      const url = editingProduct ? "/api/products/" + editingProduct.id : "/api/products"
      const method = editingProduct ? "PATCH" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (result.success) {
        setEditDialogOpen(false)
        refetch()
      } else {
        toast.error((typeof result.error === "string" ? result.error : result.error?.message) || (isZh ? "保存失败" : "Save failed"))
      }
    } catch (error: unknown) {
      console.error("保存商品失败:", error)
      toast.error(isZh ? "保存失败" : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  // 打开删除确认 Dialog
  const handleOpenDelete = (product: Product) => {
    setDeletingProduct(product)
    setDeleteDialogOpen(true)
  }

  // 确认删除
  const handleConfirmDelete = async () => {
    if (!deletingProduct) return

    try {
      const response = await fetch("/api/products/" + deletingProduct.id, {
        method: "DELETE",
      })

      const result = await response.json()

      if (result.success) {
        setDeleteDialogOpen(false)
        refetch()
      } else {
        toast.error((typeof result.error === "string" ? result.error : result.error?.message) || (isZh ? "删除失败" : "Delete failed"))
      }
    } catch (error: unknown) {
      console.error("删除商品失败:", error)
      toast.error(isZh ? "删除失败" : "Delete failed")
    }
  }

  // 切换商品上架状态
  const handleToggleStatus = async (product: Product) => {
    try {
      const response = await fetch("/api/products/" + product.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !product.isPublished }),
      })

      const result = await response.json()

      if (result.success) {
        refetch()
      } else {
        toast.error((typeof result.error === "string" ? result.error : result.error?.message) || (isZh ? "操作失败" : "Operation failed"))
      }
    } catch (error: unknown) {
      console.error("切换状态失败:", error)
      toast.error(isZh ? "操作失败" : "Operation failed")
    }
  }

  // ============================================
  // Phase 1: 快速保存（行内编辑价格/库存）
  // ============================================
  const handleQuickSave = useCallback(async (
    productId: string,
    type: "price" | "stock",
    value: number
  ): Promise<boolean> => {
    try {
      const response = await fetch("/api/products/" + productId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [type]: value }),
      })

      const result = await response.json()

      if (result.success) {
        refetch()
        return true
      } else {
        toast.error((typeof result.error === "string" ? result.error : result.error?.message) || (isZh ? "更新失败" : "Update failed"))
        return false
      }
    } catch (error: unknown) {
      console.error("快速保存失败:", error)
      toast.error(isZh ? "更新失败" : "Update failed")
      return false
    }
  }, [refetch, isZh])

  // ============================================
  // Phase 1: 批量折扣
  // ============================================
  const handleBatchDiscount = useCallback(async (
    productIds: string[],
    discountType: DiscountType,
    value: number
  ): Promise<boolean> => {
    try {
      let body: Record<string, unknown> = {}

      switch (discountType) {
        case "percentage":
          // 百分比折扣: newPrice = originalPrice * (1 - value / 100)
          body = { ids: productIds, discountType: "percentage", discountValue: value }
          break
        case "fixed":
          // 固定金额减免: newPrice = originalPrice - value
          body = { ids: productIds, discountType: "fixed", discountValue: value }
          break
        case "override":
          // 恢复原价: newPrice = originalPrice (即折扣值为0)
          body = { ids: productIds, discountType: "override", discountValue: 0 }
          break
      }

      const response = await fetch("/api/products/batch-discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const result = await response.json()

      if (result.success) {
        setSelectedProducts(new Set())
        refetch()
        return true
      } else {
        toast.error((typeof result.error === "string" ? result.error : result.error?.message) || (isZh ? "批量折扣失败" : "Batch discount failed"))
        return false
      }
    } catch (error: unknown) {
      console.error("批量折扣失败:", error)
      toast.error(isZh ? "批量折扣失败" : "Batch discount failed")
      return false
    }
  }, [refetch, isZh])

  // 全选/取消全选
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(new Set(productList.map((p) => p.id)))
    } else {
      setSelectedProducts(new Set())
    }
  }

  // 选择/取消选择单个商品
  const handleSelectProduct = (productId: string, checked: boolean) => {
    setSelectedProducts(prev => {
      const newSet = new Set(prev)
      if (checked) {
        newSet.add(productId)
      } else {
        newSet.delete(productId)
      }
      return newSet
    })
  }

  // 打开批量操作确认 Dialog
  const handleOpenBatchAction = (action: "publish" | "unpublish" | "delete" | "discount") => {
    setBatchAction(action)
    setBatchDialogOpen(true)
  }

  // 执行批量操作
  const handleExecuteBatch = async () => {
    if (selectedProducts.size === 0 || !batchAction) return

    // 如果是折扣操作，关闭 dialog 让 BatchDiscountModal 处理
    if (batchAction === "discount") {
      setBatchDialogOpen(false)
      return
    }

    try {
      const ids = Array.from(selectedProducts)
      let url = "/api/products/batch?"
      let method = "PATCH"
      let body: Record<string, unknown> = {}

      if (batchAction === "delete") {
        url += "ids=" + ids.join("&ids=")
        method = "DELETE"
      } else {
        body = {
          ids,
          isPublished: batchAction === "publish",
        }
      }

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method !== "DELETE" ? JSON.stringify(body) : undefined,
      })

      const result = await response.json()

      if (result.success) {
        setBatchDialogOpen(false)
        setSelectedProducts(new Set())
        refetch()
      } else {
        toast.error((typeof result.error === "string" ? result.error : result.error?.message) || (isZh ? "批量操作失败" : "Batch operation failed"))
      }
    } catch (error: unknown) {
      console.error("批量操作失败:", error)
      toast.error(isZh ? "批量操作失败" : "Batch operation failed")
    }
  }

  // useMemo 优化：格式化后的产品列表
  const formattedProducts = useMemo<Array<Product & { formattedPrice: string; formattedDate: string }>>(() => {
    return productList.map((product) => ({
      ...product,
      formattedPrice: new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(product.price),
      formattedDate: new Date(product.createdAt).toLocaleDateString(isZh ? "zh-CN" : "en-US"),
    }))
  }, [productList, isZh])

  // 选中的商品数据（用于批量折扣）
  const selectedProductData = useMemo(() => {
    return productList
      .filter((p) => selectedProducts.has(p.id))
      .map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
      }))
  }, [productList, selectedProducts])

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Package}
        title={adminT("productManagement")}
        actions={
          <Button onClick={() => handleOpenEdit()}>
            <Plus className="w-4 h-4 mr-2" />
            {adminT("addProduct")}
          </Button>
        }
      />

      {/* 搜索和筛选 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            {/* 关键词搜索 */}
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={adminT("products.searchPlaceholder")}
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>

            {/* 分类筛选 */}
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value)
                setPagination(prev => ({ ...prev, page: 1 }))
              }}
              className="w-full rounded-md border bg-background px-3 py-2 sm:w-auto sm:min-w-[150px]"
            >
              <option value="">{adminT("products.allCategories")}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <Button variant="outline" onClick={handleSearch}>
              <Search className="w-4 h-4 mr-2" />
              {adminT("products.search")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 商品列表 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {adminT("products.listTitle")}
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({pagination.total} {isZh ? "件商品" : "items"})
              </span>
            </div>
            {selectedProducts.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">
                  {isZh ? "已选择" : "Selected"} {selectedProducts.size} {isZh ? "项" : "items"}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenBatchAction("publish")}
                >
                  <ToggleRight className="w-4 h-4 mr-1" />
                  {adminT("batchPublish")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenBatchAction("unpublish")}
                >
                  <ToggleLeft className="w-4 h-4 mr-1" />
                  {adminT("batchUnpublish")}
                </Button>
                {/* Phase 1: 批量折扣按钮 */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenBatchAction("discount")}
                  className="text-info hover:opacity-80"
                >
                  <Percent className="w-4 h-4 mr-1" />
                  {isZh ? "批量折扣" : "Discount"}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleOpenBatchAction("delete")}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  {adminT("batchDelete")}
                </Button>
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <>
              <div className="md:hidden space-y-4">
                {Array.from({ length: 5 }, (_, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 animate-pulse">
                    <div className="flex items-start gap-3">
                      <Skeleton className="w-16 h-16 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="w-12 py-3 px-4"><Skeleton className="h-4 w-4" /></th>
                      <th className="text-left py-3 px-4 font-medium">{adminT("productName")}</th>
                      <th className="text-left py-3 px-4 font-medium">{adminT("category")}</th>
                      <th className="text-left py-3 px-4 font-medium">{adminT("price")}</th>
                      <th className="text-left py-3 px-4 font-medium">{adminT("stock")}</th>
                      <th className="text-left py-3 px-4 font-medium">{adminT("status")}</th>
                      <th className="text-left py-3 px-4 font-medium">{adminT("created")}</th>
                      <th className="text-right py-3 px-4 font-medium">{adminT("actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 5 }, (_, i) => (
                      <tr key={i} className="border-b">
                        <td className="py-3 px-4"><Skeleton className="h-4 w-4" /></td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <Skeleton className="w-10 h-10 rounded" />
                            <div className="space-y-1">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-3 w-16" />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-4 w-16" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-4 w-12" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-4 w-12" /></td>
                        <td className="py-3 px-4"><Skeleton className="h-4 w-20" /></td>
                        <td className="py-3 px-4 text-right"><Skeleton className="h-8 w-16 ml-auto" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : isError ? (
            <div role="alert" className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
              <AlertCircle className="mb-3 h-10 w-10 text-destructive" aria-hidden="true" />
              <p className="text-sm font-medium text-destructive">
                {isZh ? "加载商品列表失败或无访问权限，请稍后重试" : "Failed to load products or insufficient permissions"}
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
                <RefreshCw className="mr-2 h-4 w-4" />
                {isZh ? "重新加载" : "Retry"}
              </Button>
            </div>
          ) : productList.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {adminT("noData")}
            </div>
          ) : (
            <>
              {/* 移动端卡片视图：纯 CSS 响应式切换 */}
              <div className="md:hidden">
                {productList.map((product) => (
                  <MobileProductCard
                    key={product.id}
                    product={product}
                    onEdit={handleOpenEdit}
                    onDelete={handleOpenDelete}
                    onToggleStatus={handleToggleStatus}
                    isZh={isZh}
                  />
                ))}
              </div>
              {/* PC 端表格视图 - Phase 1: 集成快速操作组件 */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="w-12 py-3 px-4">
                      <Checkbox
                        checked={productList.length > 0 && selectedProducts.size === productList.length}
                        onCheckedChange={handleSelectAll}
                      />
                    </th>
                    <th className="text-left py-3 px-4 font-medium">{adminT("productName")}</th>
                    <th className="text-left py-3 px-4 font-medium">{adminT("category")}</th>
                    <th className="text-left py-3 px-4 font-medium">{adminT("price")}</th>
                    <th className="text-left py-3 px-4 font-medium">{adminT("stock")}</th>
                    <th className="text-left py-3 px-4 font-medium">{adminT("status")}</th>
                    <th className="text-left py-3 px-4 font-medium">{adminT("created")}</th>
                    <th className="text-right py-3 px-4 font-medium">{adminT("actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {productList.map((product) => (
                    <tr key={product.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">
                        <Checkbox
                          checked={selectedProducts.has(product.id)}
                          onCheckedChange={(checked) => handleSelectProduct(product.id, !!checked)}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {product.images && product.images.length > 0 ? (
                            <div className="w-10 h-10 rounded bg-muted overflow-hidden flex-shrink-0">
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded bg-muted flex items-center justify-center flex-shrink-0">
                              <ImageIcon className="w-5 h-5 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <span className="font-medium">{product.name}</span>
                            {product.sku && (
                              <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {product.category ? (
                          <span className="px-2 py-1 text-xs rounded-full border">{product.category.name}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      {/* Phase 1: 快速编辑价格 */}
                      <td className="py-3 px-4">
                        <QuickEditCell
                          value={product.price}
                          type="price"
                          productId={product.id}
                          onSave={handleQuickSave}
                        />
                      </td>
                      {/* Phase 1: 快速调整库存 */}
                      <td className="py-3 px-4">
                        <StockAdjuster
                          stock={product.stock}
                          productId={product.id}
                          onSave={(id, newStock) => handleQuickSave(id, "stock", newStock)}
                          compact={true}
                        />
                      </td>
                      {/* Phase 1: 上下架开关 */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={product.isPublished}
                            onCheckedChange={() => handleToggleStatus(product)}
                          />
                          <span className={`text-sm ${product.isPublished ? "text-success" : "text-muted-foreground"}`}>
                            {product.isPublished
                              ? (isZh ? "上架" : "Active")
                              : (isZh ? "下架" : "Inactive")}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-sm">
                        {formattedProducts.find((p) => p.id === product.id)?.formattedDate}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(product)}
                          >
                            {adminT("edit")}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDelete(product)}
                            className="text-destructive hover:text-destructive"
                          >
                            {adminT("delete")}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}

          {/* 分页 */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                {adminT("previous")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {pagination.page} / {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                {adminT("next")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 创建/编辑 Dialog (PC) / Sheet (移动端) */}
      {isMobile ? (
        <Sheet open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <SheetContent side="bottom" className="rounded-t-2xl pb-safe max-h-[85vh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>
                {editingProduct
                  ? adminT("editProduct")
                  : adminT("addProduct")}
              </SheetTitle>
            </SheetHeader>
            <div className="space-y-4 py-4">
              {/* 商品名称 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("productName")} *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, name: e.target.value }))
                    if (errors.name) setErrors(prev => ({ ...prev, name: "" }))
                  }}
                  placeholder={adminT("enterProductName")}
                  className="h-12"
                />
                {errors.name && (
                  <p className="text-xs text-destructive mt-1">{errors.name}</p>
                )}
              </div>

              {/* 商品描述 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("description")} *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, description: e.target.value }))
                    if (errors.description) setErrors(prev => ({ ...prev, description: "" }))
                  }}
                  placeholder={adminT("enterProductDescription")}
                  className="w-full min-h-[100px] px-3 py-3 border rounded-md bg-background resize-none"
                />
                {errors.description && (
                  <p className="text-xs text-destructive mt-1">{errors.description}</p>
                )}
              </div>

              {/* 价格和库存 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    {adminT("price")} *
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, price: e.target.value }))
                      if (errors.price) setErrors(prev => ({ ...prev, price: "" }))
                    }}
                    placeholder="0.00"
                    className="h-12"
                  />
                  {errors.price && (
                    <p className="text-xs text-destructive mt-1">{errors.price}</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    {adminT("stock")}
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, stock: e.target.value }))
                      if (errors.stock) setErrors(prev => ({ ...prev, stock: "" }))
                    }}
                    placeholder="0"
                    className="h-12"
                  />
                  {errors.stock && (
                    <p className="text-xs text-destructive mt-1">{errors.stock}</p>
                  )}
                </div>
              </div>

              {/* SKU */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("sku")}
                </label>
                <Input
                  value={formData.sku}
                  onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                  placeholder={adminT("skuPlaceholder")}
                  className="h-12"
                />
              </div>

              {/* 分类 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("category")}
                </label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData(prev => ({ ...prev, categoryId: e.target.value }))}
                  className="w-full px-3 py-3 border rounded-md bg-background h-12"
                >
                  <option value="">{adminT("selectCategory")}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 图片链接 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("imageUrls")}
                  <span className="text-xs text-muted-foreground font-normal ml-1">
                    ({adminT("separateMultipleUrls")})
                  </span>
                </label>
                <textarea
                  value={formData.images}
                  onChange={(e) => setFormData(prev => ({ ...prev, images: e.target.value }))}
                  placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                  className="w-full min-h-[80px] px-3 py-3 border rounded-md bg-background resize-none"
                />
              </div>

              {/* 上架状态 */}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant={formData.isPublished ? "default" : "outline"}
                  size="sm"
                  className="h-12 flex-1"
                  onClick={() => setFormData(prev => ({ ...prev, isPublished: true }))}
                >
                  {adminT("active")}
                </Button>
                <Button
                  type="button"
                  variant={!formData.isPublished ? "default" : "outline"}
                  size="sm"
                  className="h-12 flex-1"
                  onClick={() => setFormData(prev => ({ ...prev, isPublished: false }))}
                >
                  {adminT("inactive")}
                </Button>
              </div>
            </div>
            <SheetFooter className="flex flex-row gap-2 pt-2 border-t">
              <Button
                variant="outline"
                className="flex-1 h-12"
                onClick={() => setEditDialogOpen(false)}
              >
                {adminT("cancel")}
              </Button>
              <Button
                className="flex-1 h-12"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? adminT("saving") : adminT("save")}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingProduct
                  ? adminT("editProduct")
                  : adminT("addProduct")}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* 商品名称 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("productName")} *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, name: e.target.value }))
                    if (errors.name) setErrors(prev => ({ ...prev, name: "" }))
                  }}
                  placeholder={adminT("enterProductName")}
                />
                {errors.name && (
                  <p className="text-xs text-destructive mt-1">{errors.name}</p>
                )}
              </div>

              {/* 商品描述 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("description")} *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, description: e.target.value }))
                    if (errors.description) setErrors(prev => ({ ...prev, description: "" }))
                  }}
                  placeholder={adminT("enterProductDescription")}
                  className="w-full min-h-[100px] px-3 py-2 border rounded-md bg-background resize-none"
                />
                {errors.description && (
                  <p className="text-xs text-destructive mt-1">{errors.description}</p>
                )}
              </div>

              {/* 价格和库存 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    {adminT("price")} *
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, price: e.target.value }))
                      if (errors.price) setErrors(prev => ({ ...prev, price: "" }))
                    }}
                    placeholder="0.00"
                  />
                  {errors.price && (
                    <p className="text-xs text-destructive mt-1">{errors.price}</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    {adminT("stock")}
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, stock: e.target.value }))
                      if (errors.stock) setErrors(prev => ({ ...prev, stock: "" }))
                    }}
                    placeholder="0"
                  />
                  {errors.stock && (
                    <p className="text-xs text-destructive mt-1">{errors.stock}</p>
                  )}
                </div>
              </div>

              {/* SKU */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("sku")}
                </label>
                <Input
                  value={formData.sku}
                  onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                  placeholder={adminT("skuPlaceholder")}
                />
              </div>

              {/* 分类 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("category")}
                </label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData(prev => ({ ...prev, categoryId: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="">{adminT("selectCategory")}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 图片链接 */}
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {adminT("imageUrls")}
                  <span className="text-xs text-muted-foreground font-normal ml-1">
                    ({adminT("separateMultipleUrls")})
                  </span>
                </label>
                <textarea
                  value={formData.images}
                  onChange={(e) => setFormData(prev => ({ ...prev, images: e.target.value }))}
                  placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                  className="w-full min-h-[80px] px-3 py-2 border rounded-md bg-background resize-none"
                />
              </div>

              {/* 上架状态 */}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant={formData.isPublished ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFormData(prev => ({ ...prev, isPublished: true }))}
                >
                  {adminT("active")}
                </Button>
                <Button
                  type="button"
                  variant={!formData.isPublished ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFormData(prev => ({ ...prev, isPublished: false }))}
                >
                  {adminT("inactive")}
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                {adminT("cancel")}
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? adminT("saving") : adminT("save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* 删除确认 Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{adminT("confirmDelete")}</DialogTitle>
          </DialogHeader>
          <p className="py-4">
            {isZh
              ? "确定要删除商品「" + deletingProduct?.name + "」吗？此操作不可撤销。"
              : "Are you sure you want to delete product 「" + deletingProduct?.name + "」? This action cannot be undone."}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {adminT("cancel")}
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              {adminT("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量操作确认 Dialog */}
      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {batchAction === "publish" && adminT("confirmBatchPublish")}
              {batchAction === "unpublish" && adminT("confirmBatchUnpublish")}
              {batchAction === "delete" && adminT("confirmBatchDelete")}
              {batchAction === "discount" && (isZh ? "批量设置折扣" : "Batch Discount")}
            </DialogTitle>
          </DialogHeader>
          <p className="py-4">
            {batchAction === "publish" && (isZh
              ? "确定要上架所选的 " + selectedProducts.size + " 个商品吗？"
              : "Are you sure you want to publish the selected " + selectedProducts.size + " products?")}
            {batchAction === "unpublish" && (isZh
              ? "确定要下架所选的 " + selectedProducts.size + " 个商品吗？"
              : "Are you sure you want to unpublish the selected " + selectedProducts.size + " products?")}
            {batchAction === "delete" && (isZh
              ? "确定要删除所选的 " + selectedProducts.size + " 个商品吗？此操作不可撤销。"
              : "Are you sure you want to delete the selected " + selectedProducts.size + " products? This action cannot be undone.")}
            {batchAction === "discount" && (isZh
              ? "确定要为所选的 " + selectedProducts.size + " 个商品设置折扣吗？"
              : "Are you sure you want to apply discount to the selected " + selectedProducts.size + " products?")}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDialogOpen(false)}>
              {adminT("cancel")}
            </Button>
            {batchAction === "delete" ? (
              <Button variant="destructive" onClick={handleExecuteBatch}>
                {adminT("delete")}
              </Button>
            ) : (
              <Button onClick={handleExecuteBatch}>
                {adminT("confirm")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Phase 1: 批量折扣弹窗 */}
      <BatchDiscountModal
        open={batchAction === "discount" && batchDialogOpen}
        onClose={() => {
          setBatchDialogOpen(false)
          setBatchAction(null)
        }}
        selectedProducts={selectedProductData}
        onApply={handleBatchDiscount}
      />

      {/* 批量操作栏（仅桌面端展示，使用纯 CSS 断点隐藏） */}
      {selectedProducts.size > 0 && (
        <div className="hidden md:block">
          <BatchActionBar
            selectedCount={selectedProducts.size}
            onPublish={() => handleOpenBatchAction("publish")}
            onUnpublish={() => handleOpenBatchAction("unpublish")}
            onDelete={() => handleOpenBatchAction("delete")}
            onDiscount={() => handleOpenBatchAction("discount")}
            onClear={() => setSelectedProducts(new Set())}
            isZh={isZh}
          />
        </div>
      )}
    </div>
  )
}
