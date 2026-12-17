/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：为页头增加窄屏换行并为角色表格增加横向滚动保护。
 * 修改模型：Gemini
 */

"use client"

import { useState, useMemo } from "react"
import { useList } from "@refinedev/core"
import { Shield, Plus, Pencil, Trash2, Check, Loader2, Search } from "lucide-react"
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
import { useTranslations, useLocale } from "next-intl"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { AdminTableState } from "@/components/admin/AdminTableState"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { unwrapListData } from "@/lib/refine-data-provider"

interface Permission {
  id: string
  name: string
  label: string
  type: "PAGE" | "ACTION"
}

interface Role {
  id: string
  name: string
  label: string
  description: string | null
  permissions: { id: string; name: string; label: string }[]
  adminCount: number
}

export default function RolesPage() {
  const t = useTranslations('admin.roles')
  const locale = useLocale()
  const isZh = locale === "zh"

  const { query: { data: rolesData, isLoading: loading, isError, refetch: refetchRoles } } = useList({
    resource: "roles",
    pagination: { currentPage: 1, pageSize: 100 },
  })

  const { query: { data: permissionsData, refetch: refetchPermissions } } = useList({
    resource: "permissions",
    pagination: { currentPage: 1, pageSize: 100 },
  })

  const roles = useMemo<Role[]>(
    () => unwrapListData<Role>(rolesData?.data),
    [rolesData]
  )

  const permissions = useMemo<Permission[]>(
    () => unwrapListData<Permission>(permissionsData?.data),
    [permissionsData]
  )

  const refetchAll = () => {
    refetchRoles()
    refetchPermissions()
  }

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [deletingRole, setDeletingRole] = useState<Role | null>(null)

  const [formData, setFormData] = useState({
    name: "",
    label: "",
    description: "",
    permissionIds: [] as string[],
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [permissionSearch, setPermissionSearch] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const filteredPermissions = useMemo(() => {
    const q = permissionSearch.trim().toLowerCase()
    if (!q) return permissions
    return permissions.filter(
      (p) => p.label.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
    )
  }, [permissions, permissionSearch])

  const pagePermissions = useMemo(
    () => filteredPermissions.filter((p) => p.type === "PAGE"),
    [filteredPermissions]
  )
  const actionPermissions = useMemo(
    () => filteredPermissions.filter((p) => p.type === "ACTION"),
    [filteredPermissions]
  )

  const handleOpenCreate = () => {
    setEditingRole(null)
    setFormData({ name: "", label: "", description: "", permissionIds: [] })
    setFormErrors({})
    setPermissionSearch("")
    setDialogOpen(true)
  }

  const handleOpenEdit = (role: Role) => {
    setEditingRole(role)
    setFormData({
      name: role.name,
      label: role.label,
      description: role.description || "",
      permissionIds: role.permissions.map((p) => p.id),
    })
    setFormErrors({})
    setPermissionSearch("")
    setDialogOpen(true)
  }

  const handleOpenDelete = (role: Role) => {
    setDeletingRole(role)
    setDeleteDialogOpen(true)
  }

  const handlePermissionChange = (permissionId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      permissionIds: checked
        ? [...prev.permissionIds, permissionId]
        : prev.permissionIds.filter((id) => id !== permissionId),
    }))
  }

  const handleGroupToggleAll = (permList: Permission[]) => {
    const groupIds = permList.map((p) => p.id)
    const allSelected = groupIds.length > 0 && groupIds.every((id) => formData.permissionIds.includes(id))
    setFormData((prev) => ({
      ...prev,
      permissionIds: allSelected
        ? prev.permissionIds.filter((id) => !groupIds.includes(id))
        : Array.from(new Set([...prev.permissionIds, ...groupIds])),
    }))
  }

  const validateRoleForm = (): boolean => {
    const nextErrors: Record<string, string> = {}
    if (!formData.name.trim()) {
      nextErrors.name = isZh ? "请输入角色标识符" : "Role identifier is required"
    }
    if (!formData.label.trim()) {
      nextErrors.label = isZh ? "请输入角色名称" : "Role name is required"
    }
    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateRoleForm()) return

    try {
      setSubmitting(true)
      const url = editingRole
        ? `/api/admin/roles/${editingRole.id}`
        : "/api/admin/roles"
      const method = editingRole ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await res.json()
      if (data.success) {
        setDialogOpen(false)
        toast.success(
          editingRole
            ? isZh ? "角色已更新" : "Role updated"
            : isZh ? "角色已创建" : "Role created"
        )
        refetchAll()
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
    if (!deletingRole) return

    try {
      setSubmitting(true)
      const res = await fetch(`/api/admin/roles/${deletingRole.id}`, {
        method: "DELETE",
      })
      const data = await res.json()
      if (data.success) {
        setDeleteDialogOpen(false)
        toast.success(isZh ? "角色已删除" : "Role deleted")
        refetchAll()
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

  const renderPermissionGroup = (
    title: string,
    permList: Permission[]
  ) => {
    const selectedInGroup = permList.filter((p) => formData.permissionIds.includes(p.id)).length
    const allSelected = permList.length > 0 && selectedInGroup === permList.length
    return (
      <div className="space-y-3 rounded-lg border p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-medium text-foreground">
            {title}
            <span className="ml-2 text-xs text-muted-foreground">
              ({selectedInGroup}/{permList.length})
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => handleGroupToggleAll(permList)}
          >
            {allSelected
              ? isZh ? "取消全选" : "Deselect All"
              : isZh ? "全选本组" : "Select All"}
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {permList.map((permission) => (
            <label
              key={permission.id}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/50"
            >
              <Checkbox
                checked={formData.permissionIds.includes(permission.id)}
                onCheckedChange={(checked) =>
                  handlePermissionChange(permission.id, Boolean(checked))
                }
              />
              <span className="truncate text-sm" title={permission.name}>
                {permission.label}
              </span>
            </label>
          ))}
        </div>
      </div>
    )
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
              {t('createRole')}
            </Button>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>{t('roleList')}</CardTitle>
            <CardDescription>
              {t('roleListDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminTableState
              loading={loading}
              error={isError}
              isEmpty={roles.length === 0}
              emptyMessage={t('noRolesFound')}
              onRetry={() => void refetchRoles()}
            >
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('tableHeaders.roleName')}</TableHead>
                    <TableHead>{t('tableHeaders.identifier')}</TableHead>
                    <TableHead>{t('tableHeaders.description')}</TableHead>
                    <TableHead>{t('tableHeaders.permissions')}</TableHead>
                    <TableHead>{t('tableHeaders.admins')}</TableHead>
                    <TableHead className="text-right">
                      {t('tableHeaders.actions')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell className="font-medium">{role.label}</TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {role.name}
                        </code>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {role.description || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {role.permissions.length} {t('permissions')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {role.adminCount} {t('admins')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleOpenEdit(role)}
                            title={isZh ? "编辑角色" : "Edit role"}
                            aria-label={isZh ? `编辑角色 ${role.label}` : `Edit role ${role.label}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleOpenDelete(role)}
                            title={isZh ? "删除角色" : "Delete role"}
                            aria-label={isZh ? `删除角色 ${role.label}` : `Delete role ${role.label}`}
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? t('editRole') : t('createRole')}
            </DialogTitle>
            <DialogDescription>
              {editingRole ? t('editRoleDescription') : t('createRoleDescription')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">
                  {t('form.roleIdentifier')} *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: "" }))
                  }}
                  placeholder={t('form.roleIdentifierPlaceholder')}
                  disabled={!!editingRole}
                />
                {formErrors.name && (
                  <p className="text-xs text-destructive">{formErrors.name}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="label">
                  {t('form.roleName')} *
                </Label>
                <Input
                  id="label"
                  value={formData.label}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, label: e.target.value }))
                    if (formErrors.label) setFormErrors((prev) => ({ ...prev, label: "" }))
                  }}
                  placeholder={t('form.roleNamePlaceholder')}
                />
                {formErrors.label && (
                  <p className="text-xs text-destructive">{formErrors.label}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">
                {t('form.description')}
              </Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder={t('form.descriptionPlaceholder')}
              />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>{t('form.permissions')}</Label>
                <div className="relative w-full sm:w-56">
                  <Search className="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={permissionSearch}
                    onChange={(event) => setPermissionSearch(event.target.value)}
                    placeholder={isZh ? "筛选权限名称或标识..." : "Filter permissions..."}
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              </div>
              {pagePermissions.length > 0 &&
                renderPermissionGroup(
                  t('form.pagePermissions'),
                  pagePermissions
                )}
              {actionPermissions.length > 0 &&
                renderPermissionGroup(
                  t('form.actionPermissions'),
                  actionPermissions
                )}
              {pagePermissions.length === 0 && actionPermissions.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  {isZh ? "未找到匹配的权限项" : "No matching permissions"}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('buttons.cancel')}
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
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
              {t('confirmDelete.description', { roleName: deletingRole?.label || '' })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {t('buttons.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={submitting}>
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
