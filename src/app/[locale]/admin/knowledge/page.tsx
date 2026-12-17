/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：优化知识库页头、筛选下拉及文章卡片的移动端换行自适应。
 * 修改模型：Gemini
 */

"use client"

import { useEffect, useMemo, useState } from "react"
import { useList } from "@refinedev/core"
import {
  Plus,
  Search,
  Edit,
  Trash2,
  BookOpen,
  Tag,
  FolderOpen,
  History,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { AdminTableState } from "@/components/admin/AdminTableState"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { unwrapListData } from "@/lib/refine-data-provider"
import { useTranslations, useLocale } from "next-intl"
import { toast } from "sonner"

type KnowledgeStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED"

interface KnowledgeItem {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  version: number
  status: KnowledgeStatus
  createdAt: string
  updatedAt: string
  createdBy: string
  categoryRelation?: { id: string; name: string }
  history?: Array<{
    version: number
    changedAt: string
    changedBy: string
  }>
}

interface KnowledgeCategory {
  id: string
  name: string
  parentId?: string
  order: number
  _count?: { articles: number }
}

interface PaginationState {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

interface KnowledgeListPayload {
  list?: KnowledgeItem[]
  pagination?: PaginationState
}

interface KnowledgeFormData {
  title: string
  content: string
  category: string
  tags: string
  status: KnowledgeStatus
}

const DEFAULT_FORM_DATA: KnowledgeFormData = {
  title: "",
  content: "",
  category: "",
  tags: "",
  status: "DRAFT",
}

export default function KnowledgePage() {
  const t = useTranslations("admin.knowledge")
  const locale = useLocale()
  const isZh = locale === "zh"

  const [searchKeyword, setSearchKeyword] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<KnowledgeStatus | "">("")
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pageSize: 10, total: 0, totalPages: 0 })

  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false)
  const [formData, setFormData] = useState<KnowledgeFormData>(DEFAULT_FORM_DATA)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null)
  const [deletingItem, setDeletingItem] = useState<KnowledgeItem | null>(null)
  const [selectedHistory, setSelectedHistory] = useState<KnowledgeItem | null>(null)
  const [saving, setSaving] = useState(false)

  const {
    query: { data: knowledgeData, isLoading: loading, isError, refetch: refetchKnowledge },
  } = useList({
    resource: "knowledge",
    pagination: {
      currentPage: pagination.page,
      pageSize: pagination.pageSize,
    },
    filters: [
      ...(searchKeyword ? [{ field: "keyword", operator: "eq" as const, value: searchKeyword }] : []),
      ...(selectedCategory ? [{ field: "category", operator: "eq" as const, value: selectedCategory }] : []),
      ...(selectedStatus ? [{ field: "status", operator: "eq" as const, value: selectedStatus }] : []),
    ],
    queryOptions: {
      enabled: true,
    },
  })

  const {
    query: { data: categoriesData, refetch: refetchCategories },
  } = useList({
    resource: "knowledge-categories",
    pagination: { currentPage: 1, pageSize: 100 },
    queryOptions: {
      enabled: true,
    },
  })

  const knowledgeList = useMemo<KnowledgeItem[]>(
    () => unwrapListData<KnowledgeItem>(knowledgeData?.data),
    [knowledgeData]
  )

  useEffect(() => {
    const nextPagination = (knowledgeData?.data as KnowledgeListPayload | undefined)?.pagination
    if (!nextPagination && knowledgeData?.total === undefined) return

    setPagination((current) =>
      current.page === (nextPagination?.page ?? current.page) &&
      current.pageSize === (nextPagination?.pageSize ?? current.pageSize) &&
      current.total === (nextPagination?.total ?? knowledgeData?.total ?? current.total) &&
      current.totalPages ===
        (nextPagination?.totalPages ?? Math.ceil((knowledgeData?.total ?? current.total) / current.pageSize))
        ? current
        : {
            page: nextPagination?.page ?? current.page,
            pageSize: nextPagination?.pageSize ?? current.pageSize,
            total: nextPagination?.total ?? knowledgeData?.total ?? current.total,
            totalPages:
              nextPagination?.totalPages ?? Math.ceil((knowledgeData?.total ?? current.total) / current.pageSize),
          }
    )
  }, [knowledgeData])

  const categories = useMemo<KnowledgeCategory[]>(
    () => unwrapListData<KnowledgeCategory>(categoriesData?.data),
    [categoriesData]
  )

  const refetchAll = () => {
    refetchKnowledge()
    refetchCategories()
  }

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, page: 1 }))
    refetchKnowledge()
  }

  const handleOpenEdit = (item?: KnowledgeItem) => {
    if (item) {
      setEditingItem(item)
      setFormData({
        title: item.title,
        content: item.content,
        category: item.category,
        tags: item.tags.join(", "),
        status: item.status,
      })
    } else {
      setEditingItem(null)
      setFormData(DEFAULT_FORM_DATA)
    }
    setFormErrors({})
    setEditDialogOpen(true)
  }

  const validateKnowledgeForm = (): boolean => {
    const nextErrors: Record<string, string> = {}
    if (!formData.title.trim()) {
      nextErrors.title = isZh ? "请输入文章标题" : "Title is required"
    }
    if (!formData.content.trim()) {
      nextErrors.content = isZh ? "请输入文章内容" : "Content is required"
    }
    if (!formData.category.trim()) {
      nextErrors.category = isZh ? "请选择文章分类" : "Category is required"
    }
    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateKnowledgeForm()) return
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        ...formData,
        tags: formData.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      }

      const url = editingItem ? "/api/knowledge/" + editingItem.id : "/api/knowledge"
      const method = editingItem ? "PATCH" : "POST"

      if (editingItem) {
        payload.changedBy = editingItem.createdBy
      } else {
        payload.createdBy = "admin"
      }

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (result.success) {
        setEditDialogOpen(false)
        toast.success(
          editingItem
            ? isZh ? "知识文章已更新" : "Article updated"
            : isZh ? "知识文章已创建" : "Article created"
        )
        refetchAll()
      } else {
        toast.error(result.error || t("saveFailed"))
      }
    } catch (error: unknown) {
      console.error("保存知识失败:", error)
      toast.error(t("saveFailed"))
    } finally {
      setSaving(false)
    }
  }

  const handleOpenDelete = (item: KnowledgeItem) => {
    setDeletingItem(item)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return

    try {
      const response = await fetch(`/api/knowledge/${deletingItem.id}`, {
        method: "DELETE",
      })

      const result = await response.json()

      if (result.success) {
        setDeleteDialogOpen(false)
        toast.success(isZh ? "文章已删除" : "Article deleted")
        refetchKnowledge()
      } else {
        toast.error(result.error || t("deleteFailed"))
      }
    } catch (error: unknown) {
      console.error("删除知识失败:", error)
      toast.error(t("deleteFailed"))
    }
  }

  const handleViewHistory = async (item: KnowledgeItem) => {
    try {
      const response = await fetch(`/api/knowledge/${item.id}`)
      const result = await response.json()

      if (result.success) {
        setSelectedHistory(result.data)
        setHistoryDialogOpen(true)
      } else {
        toast.error(isZh ? "加载版本历史失败" : "Failed to load version history")
      }
    } catch (error: unknown) {
      console.error("获取历史失败:", error)
      toast.error(isZh ? "加载版本历史失败" : "Failed to load version history")
    }
  }

  const getStatusBadge = (status: KnowledgeStatus) => {
    const config: Record<KnowledgeStatus, { className: string; key: string }> = {
      DRAFT: { className: "bg-muted text-muted-foreground", key: "status.draft" },
      PUBLISHED: { className: "bg-success text-white dark:text-[#0c1022]", key: "status.published" },
      ARCHIVED: { className: "bg-warning text-[#0c1022]", key: "status.archived" },
    }
    const { className, key } = config[status]
    return <Badge className={className}>{t(key)}</Badge>
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(isZh ? "zh-CN" : "en-US")
  }

  return (
    <>
      <div className="mx-auto max-w-7xl space-y-6">
        <AdminPageHeader
          icon={BookOpen}
          title={t("pageTitle")}
          actions={
            <Button onClick={() => handleOpenEdit()}>
              <Plus className="mr-2 h-4 w-4" />
              {t("newArticle")}
            </Button>
          }
        />

        {/* 搜索和筛选 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4">
              <div className="min-w-[200px] flex-1">
                <div className="relative">
                  <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder={t("searchPlaceholder")}
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="pl-10"
                  />
                </div>
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value)
                  setPagination((prev) => ({ ...prev, page: 1 }))
                }}
                className="w-full rounded-md border bg-background px-3 py-2 sm:w-auto"
              >
                <option value="">{t("allCategories")}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value as KnowledgeStatus | "")
                  setPagination((prev) => ({ ...prev, page: 1 }))
                }}
                className="w-full rounded-md border bg-background px-3 py-2 sm:w-auto"
              >
                <option value="">{t("allStatus")}</option>
                <option value="DRAFT">{t("status.draft")}</option>
                <option value="PUBLISHED">{t("status.published")}</option>
                <option value="ARCHIVED">{t("status.archived")}</option>
              </select>

              <Button variant="outline" onClick={handleSearch}>
                <Search className="mr-2 h-4 w-4" />
                {t("search")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 知识列表 */}
        <Card>
          <CardHeader>
            <CardTitle>
              {t("articles")}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({pagination.total} {t("items")})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AdminTableState
              loading={loading}
              error={isError}
              isEmpty={knowledgeList.length === 0}
              emptyMessage={t("noData")}
              onRetry={() => void refetchKnowledge()}
            >
              <div className="space-y-4">
                {knowledgeList.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-medium">{item.title}</h3>
                        {getStatusBadge(item.status)}
                      </div>
                      <p className="mb-2 line-clamp-2 text-sm text-muted-foreground">
                        {item.content}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <FolderOpen className="h-3 w-3" />
                          {item.category}
                        </span>
                        <span className="flex items-center gap-1">
                          <Tag className="h-3 w-3" />
                          {item.tags.slice(0, 3).join(", ")}
                          {item.tags.length > 3 && "..."}
                        </span>
                        <span>v{item.version}</span>
                        <span>{formatDate(item.updatedAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 sm:ml-4">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleViewHistory(item)}
                        aria-label={t("versionHistory")}
                        title={t("versionHistory")}
                      >
                        <History className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(item)}
                        aria-label={t("editArticle")}
                        title={t("editArticle")}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDelete(item)}
                        aria-label={t("buttons.delete")}
                        title={t("buttons.delete")}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}

                {pagination.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page <= 1}
                      onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                    >
                      {t("previous")}
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      {pagination.page} / {pagination.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    >
                      {t("next")}
                    </Button>
                  </div>
                )}
              </div>
            </AdminTableState>
          </CardContent>
        </Card>
      </div>

      {/* 创建/编辑 Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? t("editArticle") : t("newArticle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="mb-1 block text-sm font-medium">{t("form.title")} *</label>
              <Input
                value={formData.title}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                  if (formErrors.title) setFormErrors((prev) => ({ ...prev, title: "" }))
                }}
                placeholder={t("form.titlePlaceholder")}
              />
              {formErrors.title && (
                <p className="mt-1 text-xs text-destructive">{formErrors.title}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t("form.content")} *</label>
              <textarea
                value={formData.content}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, content: e.target.value }))
                  if (formErrors.content) setFormErrors((prev) => ({ ...prev, content: "" }))
                }}
                placeholder={t("form.contentPlaceholder")}
                className="min-h-[200px] w-full rounded-md border bg-background px-3 py-2"
              />
              {formErrors.content && (
                <p className="mt-1 text-xs text-destructive">{formErrors.content}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium">{t("form.category")} *</label>
                <select
                  value={formData.category}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, category: e.target.value }))
                    if (formErrors.category) setFormErrors((prev) => ({ ...prev, category: "" }))
                  }}
                  className="w-full rounded-md border bg-background px-3 py-2"
                >
                  <option value="">{t("form.selectCategory")}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <p className="mt-1 text-xs text-destructive">{formErrors.category}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t("form.status")}</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, status: e.target.value as KnowledgeStatus }))
                  }
                  className="w-full rounded-md border bg-background px-3 py-2"
                >
                  <option value="DRAFT">{t("status.draft")}</option>
                  <option value="PUBLISHED">{t("status.published")}</option>
                  <option value="ARCHIVED">{t("status.archived")}</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                {t("form.tags")}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  ({t("form.separatedByComma")})
                </span>
              </label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
                placeholder={t("form.tagsPlaceholder")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              {t("buttons.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? t("buttons.saving") : t("buttons.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("confirmDelete.title")}</DialogTitle>
          </DialogHeader>
          <p className="py-4">{t("confirmDelete.description")}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {t("buttons.cancel")}
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              {t("buttons.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 历史记录 Dialog */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("versionHistory")} - {selectedHistory?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedHistory?.history && selectedHistory.history.length > 0 ? (
              selectedHistory.history.map((h) => (
                <div key={h.version} className="rounded-lg border p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="outline">v{h.version}</Badge>
                    <span className="text-xs text-muted-foreground">{formatDate(h.changedAt)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t("changedBy")}: {h.changedBy}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground">{t("noHistory")}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistoryDialogOpen(false)}>
              {t("buttons.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
