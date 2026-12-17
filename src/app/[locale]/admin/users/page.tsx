/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：为页头增加窄屏换行并为权限表外层增加横向滚动容器，适配移动端视口。
 * 修改模型：Gemini
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import { useList } from "@refinedev/core"
import { Users, UserPlus, Search, Pencil, Trash2, RefreshCw, KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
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
import { unwrapListData, unwrapTotalCount } from "@/lib/refine-data-provider"

interface Role {
  id: string
  name: string
  label: string
}

interface AdminUser {
  id: string
  username: string
  email: string
  role: Role
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
}

interface UserFormData {
  username: string
  email: string
  password: string
  roleId: string | null
}

interface PaginationState {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

interface ListPayload<T> {
  list?: T[]
  pagination?: PaginationState
}

export default function UsersPage() {
  const t = useTranslations('admin')
  const commonT = useTranslations('common')
  const locale = useLocale()
  const isZh = locale === "zh"

  const [searchKeyword, setSearchKeyword] = useState("")
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pageSize: 20, total: 0, totalPages: 0 })

  const { query: { data: usersData, isLoading: loading, isError, refetch: refetchUsers } } = useList({
    resource: "users",
    pagination: {
      currentPage: pagination.page,
      pageSize: pagination.pageSize,
    },
    filters: [
      ...(searchKeyword ? [{ field: "keyword", operator: "eq" as const, value: searchKeyword }] : []),
    ],
  })

  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetch("/api/admin/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (active && result?.success && result.data?.id) {
          setCurrentAdminId(String(result.data.id))
        }
      })
      .catch(() => {
        // 测试或离线场景忽略当前用户信息拉取失败
      })
    return () => {
      active = false
    }
  }, [])

  const { query: { data: rolesData } } = useList({
    resource: "roles",
    pagination: {
      currentPage: 1,
      pageSize: 100,
    },
  })

  const users = useMemo<AdminUser[]>(
    () => unwrapListData<AdminUser>(usersData?.data),
    [usersData]
  )

  const roles = useMemo<Role[]>(
    () =>
      unwrapListData<Role>(rolesData?.data).map((role) => ({
        id: role.id,
        name: role.name,
        label: role.label,
      })),
    [rolesData]
  )

  useEffect(() => {
    const raw = usersData?.data as AdminUser[] | ListPayload<AdminUser> | undefined
    const rawPagination = !Array.isArray(raw) ? raw?.pagination : undefined
    if (rawPagination) {
      setPagination(rawPagination)
      return
    }
    const total = unwrapTotalCount(usersData, -1)
    if (total >= 0) {
      setPagination((prev) => ({
        ...prev,
        total,
        totalPages: Math.max(1, Math.ceil(total / prev.pageSize)),
      }))
    }
  }, [usersData])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null)
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null)
  const [formData, setFormData] = useState<UserFormData>({ username: "", email: "", password: "", roleId: "" })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [formLoading, setFormLoading] = useState(false)
  const [switchLoading, setSwitchLoading] = useState<string | null>(null)
  const [activationOperationId, setActivationOperationId] = useState<string | null>(null)
  const [activationOtp, setActivationOtp] = useState("")
  const [delegatedResetUser, setDelegatedResetUser] = useState<AdminUser | null>(null)
  const [delegatedResetOperationId, setDelegatedResetOperationId] = useState<string | null>(null)
  const [delegatedResetOtp, setDelegatedResetOtp] = useState("")

  const handleOpenCreateDialog = () => {
    setEditingUser(null)
    setFormData({ username: "", email: "", password: "", roleId: roles[0]?.id || "" })
    setFormErrors({})
    setActivationOperationId(null)
    setActivationOtp("")
    setDialogOpen(true)
  }

  const handleOpenEditDialog = (user: AdminUser) => {
    setEditingUser(user)
    setFormData({
      username: user.username,
      email: user.email,
      password: "",
      roleId: user.role.id,
    })
    setFormErrors({})
    setDialogOpen(true)
  }

  const handleOpenDeleteDialog = (user: AdminUser) => {
    setDeletingUser(user)
    setDeleteDialogOpen(true)
  }

  const handleOpenDelegatedReset = async (user: AdminUser) => {
    setDelegatedResetUser(user)
    setDelegatedResetOperationId(null)
    setDelegatedResetOtp("")
    setFormLoading(true)
    try {
      const response = await fetch(`/api/admin/users/${user.id}/delegated-reset/request`, { method: "POST" })
      const result = await response.json()
      if (!response.ok || !result.operationId) throw new Error("request failed")
      setDelegatedResetOperationId(result.operationId)
    } catch {
      setDelegatedResetUser(null)
      toast.error(isZh ? "无法发起委派重置" : "Unable to start delegated reset")
    } finally {
      setFormLoading(false)
    }
  }

  const handleConfirmDelegatedReset = async () => {
    if (!delegatedResetUser || !delegatedResetOperationId || delegatedResetOtp.length !== 6) return
    setFormLoading(true)
    try {
      const response = await fetch(`/api/admin/users/${delegatedResetUser.id}/delegated-reset/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operationId: delegatedResetOperationId, otp: delegatedResetOtp }) })
      const result = await response.json()
      if (!response.ok || !result.success) throw new Error("confirm failed")
      setDelegatedResetUser(null)
      toast.success(isZh ? "已向该管理员发送密码重置验证码" : "Password reset code sent to the administrator")
    } catch {
      toast.error(isZh ? "验证码无效或已过期" : "Invalid or expired verification code")
    } finally {
      setFormLoading(false)
    }
  }

  const validateUserForm = (): boolean => {
    const nextErrors: Record<string, string> = {}
    if (!formData.username.trim()) {
      nextErrors.username = isZh ? "请输入用户名" : "Username is required"
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = isZh ? "请输入有效的邮箱地址" : "Valid email is required"
    }
    if (!editingUser && (!formData.password || formData.password.length < 6)) {
      nextErrors.password = isZh ? "密码长度至少为 6 位" : "Password must be at least 6 characters"
    } else if (editingUser && formData.password && formData.password.length < 6) {
      nextErrors.password = isZh ? "新密码长度至少为 6 位" : "New password must be at least 6 characters"
    }
    if (!formData.roleId) {
      nextErrors.roleId = isZh ? "请选择管理员角色" : "Please select a role"
    }
    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateUserForm()) {
      return
    }

    setFormLoading(true)
    try {
      const url = editingUser ? `/api/admin/users/${editingUser.id}` : "/api/admin/users/activation/request"
      const method = editingUser ? "PATCH" : "POST"
      const body: Record<string, string> = {
        username: formData.username.trim(),
        email: formData.email.trim(),
        roleId: formData.roleId!,
      }
      if (formData.password) {
        body.password = formData.password
      }

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const result = await response.json()

      if (!editingUser && response.ok && result.operationId) {
        setActivationOperationId(result.operationId)
        toast.success(isZh ? "确认验证码已发送到您的邮箱" : "Confirmation code sent to your email")
      } else if (result.success) {
        setDialogOpen(false)
        toast.success(isZh ? "管理员信息已更新" : "Administrator updated")
        refetchUsers()
      } else {
        toast.error(result.error || (isZh ? "操作失败" : "Operation failed"))
      }
    } catch (error: unknown) {
      console.error("保存用户失败:", error)
      toast.error(isZh ? "网络异常，保存用户失败" : "Network error while saving user")
    } finally {
      setFormLoading(false)
    }
  }

  const handleConfirmActivation = async () => {
    if (!activationOperationId || activationOtp.length !== 6) return
    setFormLoading(true)
    try {
      const response = await fetch("/api/admin/users/activation/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operationId: activationOperationId, otp: activationOtp }) })
      const result = await response.json()
      if (result.success) { setDialogOpen(false); setActivationOperationId(null); setActivationOtp(""); refetchUsers(); toast.success(isZh ? "管理员已创建" : "Administrator created") }
      else toast.error(result.error || (isZh ? "验证码无效或已过期" : "Invalid or expired verification code"))
    } finally { setFormLoading(false) }
  }

  const handleToggleActive = async (user: AdminUser) => {
    if (currentAdminId && user.id === currentAdminId) {
      toast.warning(isZh ? "不能停用当前登录的管理员账号" : "Cannot deactivate your own account")
      return
    }
    setSwitchLoading(user.id)
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      })
      const result = await response.json()

      if (result.success) {
        toast.success(
          !user.isActive
            ? isZh ? `已启用管理员 ${user.username}` : `Activated ${user.username}`
            : isZh ? `已停用管理员 ${user.username}` : `Deactivated ${user.username}`
        )
        refetchUsers()
      } else {
        toast.error(result.error || (isZh ? "更新状态失败" : "Failed to update status"))
      }
    } catch (error: unknown) {
      console.error("更新用户状态失败:", error)
      toast.error(isZh ? "网络异常，更新状态失败" : "Network error while updating status")
    } finally {
      setSwitchLoading(null)
    }
  }

  const handleDelete = async () => {
    if (!deletingUser) return
    if (currentAdminId && deletingUser.id === currentAdminId) {
      toast.warning(isZh ? "不能删除当前登录的管理员账号" : "Cannot delete your own account")
      return
    }

    setFormLoading(true)
    try {
      const response = await fetch(`/api/admin/users/${deletingUser.id}`, {
        method: "DELETE",
      })
      const result = await response.json()

      if (result.success) {
        setDeleteDialogOpen(false)
        setDeletingUser(null)
        toast.success(isZh ? "管理员已删除" : "Administrator deleted")
        refetchUsers()
      } else {
        toast.error(result.error || (isZh ? "删除失败" : "Delete failed"))
      }
    } catch (error: unknown) {
      console.error("删除用户失败:", error)
      toast.error(isZh ? "网络异常，删除用户失败" : "Network error while deleting user")
    } finally {
      setFormLoading(false)
    }
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-"
    return new Date(dateStr).toLocaleString(isZh ? "zh-CN" : "en-US")
  }

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-6">
        <AdminPageHeader
          icon={Users}
          title={t("userManagement")}
          actions={
            <>
              <span className="text-sm text-muted-foreground">
                {isZh ? "共" : "Total"} {pagination.total} {isZh ? "位用户" : "users"}
              </span>
              <Button onClick={handleOpenCreateDialog} className="flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                {t("createUser")}
              </Button>
            </>
          }
        />

        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t("searchUserPlaceholder")}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("userList")}</CardTitle>
          </CardHeader>
          <CardContent>
            <AdminTableState
              loading={loading}
              error={isError}
              isEmpty={users.length === 0}
              emptyMessage={t("noData")}
              onRetry={() => void refetchUsers()}
            >
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("username")}</TableHead>
                    <TableHead>{t("email")}</TableHead>
                    <TableHead>{t("role")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead>{t("lastLogin")}</TableHead>
                    <TableHead>{t("createdAt")}</TableHead>
                    <TableHead className="text-right">{commonT("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => {
                    const isSelf = Boolean(currentAdminId && user.id === currentAdminId)
                    return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.username}
                        {isSelf && (
                          <Badge variant="outline" className="ml-2 text-[10px]">
                            {isZh ? "当前登录" : "You"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {switchLoading === user.id ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Switch
                              checked={user.isActive}
                              disabled={isSelf}
                              aria-label={isZh ? `切换 ${user.username} 启用状态` : `Toggle ${user.username} status`}
                              onCheckedChange={() => handleToggleActive(user)}
                            />
                          )}
                          <Badge variant={user.isActive ? "default" : "secondary"}>
                            {user.isActive ? t("active") : t("inactive")}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(user.lastLoginAt)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEditDialog(user)}
                            title={isZh ? "编辑管理员" : "Edit administrator"}
                            aria-label={isZh ? `编辑管理员 ${user.username}` : `Edit ${user.username}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          {user.role.name !== "super_admin" && user.isActive ? <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDelegatedReset(user)}
                            title={isZh ? "委派密码重置" : "Delegated password reset"}
                            aria-label={isZh ? `委派重置 ${user.username} 密码` : `Delegated reset for ${user.username}`}
                          >
                            <KeyRound className="w-4 h-4" />
                          </Button> : null}
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isSelf}
                            onClick={() => handleOpenDeleteDialog(user)}
                            title={isSelf ? (isZh ? "不可删除当前登录管理员" : "Cannot delete yourself") : (isZh ? "删除管理员" : "Delete administrator")}
                            aria-label={isZh ? `删除管理员 ${user.username}` : `Delete ${user.username}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    )
                  })}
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
              {editingUser
                ? t("editUser")
                : t("createUser")}
            </DialogTitle>
          </DialogHeader>
          {activationOperationId ? <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">{isZh ? "请输入发送到当前超级管理员邮箱的 6 位确认验证码。" : "Enter the six-digit confirmation code sent to the current super administrator email."}</p>
            <div className="space-y-2"><Label htmlFor="activation-otp">{isZh ? "确认验证码" : "Confirmation code"}</Label><Input id="activation-otp" inputMode="numeric" maxLength={6} value={activationOtp} onChange={(event) => setActivationOtp(event.target.value.replace(/\D/g, ""))} /></div>
          </div> : <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="username">{t("username")} *</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => {
                  setFormData({ ...formData, username: e.target.value })
                  if (formErrors.username) setFormErrors((prev) => ({ ...prev, username: "" }))
                }}
                placeholder={t("enterUsername")}
              />
              {formErrors.username && (
                <p className="text-xs text-destructive">{formErrors.username}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t("email")} *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value })
                  if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: "" }))
                }}
                placeholder={t("enterEmail")}
              />
              {formErrors.email && (
                <p className="text-xs text-destructive">{formErrors.email}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">
                {t("password")} {!editingUser && "*"}
                {editingUser && <span className="text-xs text-muted-foreground ml-1">({isZh ? "留空则不修改" : "Leave empty to keep unchanged"})</span>}
              </Label>
              <PasswordInput
                id="password"
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value })
                  if (formErrors.password) setFormErrors((prev) => ({ ...prev, password: "" }))
                }}
                placeholder={editingUser ? t("enterNewPassword") : t("enterPassword")}
              />
              {formErrors.password && (
                <p className="text-xs text-destructive">{formErrors.password}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">{t("role")} *</Label>
              <Select
                value={formData.roleId}
                onValueChange={(value) => {
                  setFormData({ ...formData, roleId: value })
                  if (formErrors.roleId) setFormErrors((prev) => ({ ...prev, roleId: "" }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("selectRole")}>
                    {roles.find((role) => role.id === formData.roleId)?.label || t("selectRole")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.roleId && (
                <p className="text-xs text-destructive">{formErrors.roleId}</p>
              )}
            </div>
          </div>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {commonT("cancel")}
            </Button>
            <Button onClick={activationOperationId ? handleConfirmActivation : handleSubmit} disabled={formLoading || Boolean(activationOperationId && activationOtp.length !== 6)}>
              {formLoading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {activationOperationId ? (isZh ? "确认并创建" : "Confirm and create") : commonT("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(delegatedResetUser)} onOpenChange={(open) => { if (!open) setDelegatedResetUser(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isZh ? "委派密码重置" : "Delegated password reset"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">{isZh ? `确认后将向 ${delegatedResetUser?.username ?? ""} 的邮箱发送密码重置验证码。请输入发送到当前超级管理员邮箱的 6 位确认验证码。` : `Confirm the six-digit code sent to the current super administrator before sending a reset code to ${delegatedResetUser?.username ?? ""}.`}</p>
            <div className="space-y-2"><Label htmlFor="delegated-reset-otp">{isZh ? "确认验证码" : "Confirmation code"}</Label><Input id="delegated-reset-otp" inputMode="numeric" maxLength={6} value={delegatedResetOtp} onChange={(event) => setDelegatedResetOtp(event.target.value.replace(/\D/g, ""))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDelegatedResetUser(null)}>{commonT("cancel")}</Button>
            <Button onClick={handleConfirmDelegatedReset} disabled={formLoading || !delegatedResetOperationId || delegatedResetOtp.length !== 6}>
              {formLoading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
              {isZh ? "确认并发送" : "Confirm and send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("confirmDelete")}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground">
              {isZh ? "确定要删除用户" : "Are you sure you want to delete user"}
              <span className="font-medium text-foreground"> {deletingUser?.username} </span>
              {isZh ? "吗？此操作无法撤销。" : "? This action cannot be undone."}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {commonT("cancel")}
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={formLoading}>
              {formLoading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              {commonT("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
