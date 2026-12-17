/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：为页头增加窄屏换行并为权限表格增加横向滚动保护。
 * 修改模型：Gemini
 */

"use client"

import { useState, useMemo } from "react"
import { useList } from "@refinedev/core"
import { Shield, Plus, Pencil, Trash2, Check, Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useTranslations, useLocale } from "next-intl"
import { toast } from "sonner"
import { AdminTableState } from "@/components/admin/AdminTableState"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { unwrapListData } from "@/lib/refine-data-provider"

interface Permission {
  id: string
  name: string
  label: string
  description: string | null
  type: "PAGE" | "ACTION" | "DATA"
  _count?: {
    roles: number
  }
  usedByRoles?: number
}

const PERMISSION_TYPES = [
  { value: "PAGE", zhLabel: "页面权限", enLabel: "Page" },
  { value: "ACTION", zhLabel: "操作权限", enLabel: "Action" },
  { value: "DATA", zhLabel: "数据权限", enLabel: "Data" },
] as const

export default function PermissionsPage() {
  const t = useTranslations('admin.permissions')
  const locale = useLocale()
  const isZh = locale === "zh"

  const { query: { data: permissionsData, isLoading: loading, isError, refetch } } = useList({
    resource: "permissions",
    pagination: { currentPage: 1, pageSize: 100 },
  })

  const permissions = useMemo<Permission[]>(
    () => unwrapListData<Permission>(permissionsData?.data),
    [permissionsData]
  )

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null)
  const [deletingPermission, setDeletingPermission] = useState<Permission | null>(null)

  const [formData, setFormData] = useState({
    name: "",
    label: "",
    description: "",
    type: "ACTION" as "PAGE" | "ACTION" | "DATA",
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const handleOpenCreate = () => {
    setEditingPermission(null)
    setFormData({ name: "", label: "", description: "", type: "ACTION" })
    setFormErrors({})
    setDialogOpen(true)
  }

  const handleOpenEdit = (permission: Permission) => {
    setEditingPermission(permission)
    setFormData({
      name: permission.name,
      label: permission.label,
      description: permission.description || "",
      type: permission.type,
    })
    setFormErrors({})
    setDialogOpen(true)
  }

  const handleOpenDelete = (permission: Permission) => {
    setDeletingPermission(permission)
    setDeleteDialogOpen(true)
  }

  const validatePermissionForm = (): boolean => {
    const nextErrors: Record<string, string> = {}
    if (!formData.name.trim()) {
      nextErrors.name = isZh ? "请输入权限标识符" : "Permission identifier is required"
    }
    if (!formData.label.trim()) {
      nextErrors.label = isZh ? "请输入权限名称" : "Permission name is required"
    }
    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validatePermissionForm()) return

    try {
      setSubmitting(true)
      const url = editingPermission
        ? `/api/admin/permissions/${editingPermission.id}`
        : "/api/admin/permissions"
      const method = editingPermission ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await res.json()
      if (data.success) {
        setDialogOpen(false)
        toast.success(
          editingPermission
            ? isZh ? "权限已更新" : "Permission updated"
            : isZh ? "权限已创建" : "Permission created"
        )
        refetch()
      } else {
        toast.error(data.error || t('operationFailed'))
      }
    } catch (error: unknown) {
      console.error("提交失败:", error)
      toast.error(t('operationFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingPermission) return

    try {
      setSubmitting(true)
      const res = await fetch(`/api/admin/permissions/${deletingPermission.id}`, {
        method: "DELETE",
      })
      const data = await res.json()
      if (data.success) {
        setDeleteDialogOpen(false)
        toast.success(isZh ? "权限已删除" : "Permission deleted")
        refetch()
      } else {
        toast.error(data.error || t('deleteFailed'))
      }
    } catch (error: unknown) {
      console.error("删除失败:", error)
      toast.error(t('deleteFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  const getTypeBadgeVariant = (type: string) => {
    switch (type) {
      case "PAGE":
        return "default"
      case "ACTION":
        return "secondary"
      case "DATA":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getTypeLabel = (type: string) => {
    const found = PERMISSION_TYPES.find((item) => item.value === type)
    return found ? (isZh ? found.zhLabel : found.enLabel) : type
  }

  if (loading) {
    return (
      <div className="flex min-h-[260px] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <>
      <div className="max-w-6xl mx-auto space-y-6">
        <AdminPageHeader
          icon={Shield}
          title={t('pageTitle')}
          actions={
            <Button onClick={handleOpenCreate}>
              <Plus className="w-4 h-4 mr-2" />
              {t('createPermission')}
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>{t('permissionList')}</CardTitle>
            <CardDescription>
              {t('permissionListDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminTableState
              loading={loading}
              error={isError}
              isEmpty={permissions.length === 0}
              emptyMessage={t('noPermissionsFound')}
              onRetry={() => void refetch()}
            >
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('tableHeaders.permissionName')}</TableHead>
                    <TableHead>{t('tableHeaders.identifier')}</TableHead>
                    <TableHead>{t('tableHeaders.type')}</TableHead>
                    <TableHead>{t('tableHeaders.description')}</TableHead>
                    <TableHead>{t('tableHeaders.usedByRoles')}</TableHead>
                    <TableHead className="text-right">
                      {t('tableHeaders.actions')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {permissions.map((permission) => (
                    <TableRow key={permission.id}>
                      <TableCell className="font-medium">{permission.label}</TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {permission.name}
                        </code>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getTypeBadgeVariant(permission.type)}>
                          {getTypeLabel(permission.type)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {permission.description || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {permission.usedByRoles || permission._count?.roles || 0} {t('roles')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleOpenEdit(permission)}
                            title={isZh ? "编辑权限" : "Edit permission"}
                            aria-label={isZh ? `编辑权限 ${permission.label}` : `Edit permission ${permission.label}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleOpenDelete(permission)}
                            title={isZh ? "删除权限" : "Delete permission"}
                            aria-label={isZh ? `删除权限 ${permission.label}` : `Delete permission ${permission.label}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </AdminTableState>
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingPermission ? t('editPermission') : t('createPermission')}
            </DialogTitle>
            <DialogDescription>
              {editingPermission ? t('editPermissionDescription') : t('createPermissionDescription')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                {t('form.permissionIdentifier')} *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                  if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: "" }))
                }}
                placeholder={t('form.permissionIdentifierPlaceholder')}
                disabled={!!editingPermission}
              />
              {formErrors.name && (
                <p className="text-xs text-destructive">{formErrors.name}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {t('form.permissionIdentifierFormat')}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="label">
                {t('form.permissionName')} *
              </Label>
              <Input
                id="label"
                value={formData.label}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, label: e.target.value }))
                  if (formErrors.label) setFormErrors((prev) => ({ ...prev, label: "" }))
                }}
                placeholder={t('form.permissionNamePlaceholder')}
              />
              {formErrors.label && (
                <p className="text-xs text-destructive">{formErrors.label}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">
                {t('form.permissionType')}
              </Label>
              <Select
                value={formData.type}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, type: value as "PAGE" | "ACTION" | "DATA" }))
                }
              >
                <SelectTrigger id="type">
                  <SelectValue>
                    {getTypeLabel(formData.type)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PERMISSION_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {isZh ? type.zhLabel : type.enLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">
                {t('form.description')}
              </Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder={t('form.descriptionPlaceholder')}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('buttons.cancel')}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('buttons.saving')}
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  {t('buttons.save')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('confirmDelete.title')}
            </DialogTitle>
            <DialogDescription>
              {t('confirmDelete.description', { permissionName: deletingPermission?.label || '' })}
            </DialogDescription>
          </DialogHeader>
          {(deletingPermission?.usedByRoles || deletingPermission?._count?.roles || 0) > 0 && (
            <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">
              {t('permissionUsedByRoles')}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {t('buttons.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={submitting || (deletingPermission?.usedByRoles || deletingPermission?._count?.roles || 0) > 0}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('buttons.deleting')}
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t('buttons.delete')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
