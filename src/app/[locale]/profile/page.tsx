/**
 * 修改时间：2026-12-16 16:50:00 +08:00
 * 修改内容：修复个人中心 MISSING_MESSAGE 报错、渲染期副作用、假保存与死链问题，并以 Dialog 替代原生 confirm()。
 * 修改模型：Gemini
 */
"use client"

import { authClient, signOut, useSession } from "@/lib/auth-client"
import { useEffect, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Loader2, User, Settings, LogOut, Package, ShoppingBag, Search, HelpCircle, PhoneCall } from "lucide-react"
import { useTranslations } from "next-intl"
import { StorefrontPageLayout } from "@/components/storefront/StorefrontPageLayout"
import { toast } from "sonner"

export default function ProfilePage() {
  const { data: session, isPending } = useSession()
  const router = useRouter()
  const t = useTranslations()
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
  })

  // 会话加载完成后再判断未登录跳转，避免渲染期副作用
  useEffect(() => {
    if (!isPending && !session) {
      router.push("/")
    }
  }, [isPending, session, router])

  // 会话用户信息就绪后同步到表单状态
  useEffect(() => {
    if (session?.user) {
      setFormData({
        name: session.user.name || "",
        email: session.user.email || "",
      })
    }
  }, [session?.user])

  // 加载中或未登录跳转过渡态
  if (isPending || !session) {
    return (
      <StorefrontPageLayout title={t("profile.title")} showBack>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-brand" />
        </div>
      </StorefrontPageLayout>
    )
  }

  /** 保存用户昵称（对接 Better Auth updateUser 接口） */
  const handleSave = async () => {
    const trimmedName = formData.name.trim()
    if (!trimmedName) {
      toast.error(t("profile.nameRequired"))
      return
    }

    setLoading(true)
    try {
      const result = await authClient.updateUser({ name: trimmedName })
      if (result?.error) {
        toast.error(result.error.message || t("profile.saveFailed"))
        return
      }
      toast.success(t("profile.savedSuccess"))
      setIsEditing(false)
    } catch {
      toast.error(t("profile.saveFailed"))
    } finally {
      setLoading(false)
    }
  }

  /** 确认退出登录 */
  const handleConfirmLogout = async () => {
    await signOut()
    setLogoutDialogOpen(false)
    toast.success(t("profile.logoutSuccess"))
    router.push("/")
  }

  /** 取消编辑并重置为当前会话值 */
  const handleCancelEdit = () => {
    setIsEditing(false)
    setFormData({
      name: session?.user?.name || "",
      email: session?.user?.email || "",
    })
  }

  /** 用户头像首字母 */
  const userInitial = (session?.user?.name || session?.user?.email || "U").charAt(0).toUpperCase()

  /** 用户显示名称 */
  const userName = session?.user?.name || session?.user?.email

  /** 用户角色 */
  const userRole = session?.user?.role || "user"

  /** 仅保留已实现且真实可用的快捷入口，避免死链与缺失词条 */
  const quickEntries = [
    { icon: Package, label: t("orders.title"), href: "/orders" },
    { icon: ShoppingBag, label: t("cart.title"), href: "/cart" },
    { icon: Search, label: t("nav.shop"), href: "/search" },
    { icon: HelpCircle, label: t("profile.help"), href: "/faq" },
    { icon: PhoneCall, label: t("nav.contact"), href: "/contact" },
  ]

  /** 账户信息编辑表单卡片（PC 与移动端复用） */
  const renderAccountCard = (idPrefix: string) => (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">{t("profile.accountInfo")}</CardTitle>
          {!isEditing ? (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} className="text-xs">
              {t("common.edit")}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={handleCancelEdit} className="text-xs">
                {t("common.cancel")}
              </Button>
              <Button size="sm" onClick={handleSave} disabled={loading} className="text-xs">
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : t("common.save")}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-name`} className="text-xs">
            {t("auth.name")}
          </Label>
          <Input
            id={`${idPrefix}-name`}
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            disabled={!isEditing}
            className="text-sm"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-email`} className="text-xs">
            {t("auth.email")}
          </Label>
          <Input
            id={`${idPrefix}-email`}
            type="email"
            value={formData.email}
            disabled
            className="text-sm"
          />
          <p className="text-[11px] text-muted-foreground">{t("profile.emailReadonlyHint")}</p>
        </div>
      </CardContent>
    </Card>
  )

  /** 安全设置卡片（PC 与移动端复用） */
  const renderSecurityCard = () => (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{t("profile.security")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button
          variant="outline"
          className="w-full justify-start text-sm"
          onClick={() => toast.info(t("profile.securityHint"))}
        >
          {t("profile.changePassword")}
        </Button>
        <p className="text-[11px] text-muted-foreground">{t("profile.securityHint")}</p>
      </CardContent>
    </Card>
  )

  return (
    <StorefrontPageLayout title={t("profile.title")} showBack>
      {/* 移动端布局 */}
      <div className="md:hidden p-3 space-y-4">
        <Card>
          <CardContent className="pt-4 flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-gradient-from to-brand-gradient-to flex items-center justify-center text-brand-foreground text-xl font-bold mb-3">
              {userInitial}
            </div>
            <p className="font-medium text-sm">{userName}</p>
            <p className="text-xs text-muted-foreground">{userRole}</p>

            <div className="w-full mt-4 space-y-1">
              <Button variant="ghost" className="w-full justify-start text-sm" onClick={() => router.push("/orders")}>
                <User className="w-4 h-4 mr-2" />
                {t("orders.title")}
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 text-sm"
                onClick={() => setLogoutDialogOpen(true)}
              >
                <LogOut className="w-4 h-4 mr-2" />
                {t("auth.logout")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 移动端宫格快捷入口 */}
        <Card>
          <CardContent className="pt-4">
            <div className="grid grid-cols-5 gap-2">
              {quickEntries.map((entry) => (
                <button
                  key={entry.href}
                  type="button"
                  onClick={() => router.push(entry.href)}
                  className="flex flex-col items-center gap-1.5 py-2 rounded-lg hover:bg-muted/60 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <entry.icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <span className="text-[11px] text-muted-foreground text-center leading-tight">{entry.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {renderAccountCard("mobile-profile")}
        {renderSecurityCard()}
      </div>

      {/* PC 端布局：左侧导航 + 右侧内容 */}
      <div className="hidden md:flex md:gap-6 p-3 md:p-4">
        <aside className="md:w-1/4">
          <div className="sticky top-16 space-y-4">
            <Card>
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-gradient-from to-brand-gradient-to flex items-center justify-center text-brand-foreground text-xl font-bold mb-3">
                  {userInitial}
                </div>
                <p className="font-medium text-sm">{userName}</p>
                <p className="text-xs text-muted-foreground">{userRole}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-3 space-y-1">
                <Button variant="ghost" className="w-full justify-start text-sm" onClick={() => router.push("/orders")}>
                  <User className="w-4 h-4 mr-2" />
                  {t("orders.title")}
                </Button>
                <Button variant="ghost" className="w-full justify-start text-sm" onClick={() => router.push("/faq")}>
                  <Settings className="w-4 h-4 mr-2" />
                  {t("profile.help")}
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 text-sm"
                  onClick={() => setLogoutDialogOpen(true)}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {t("auth.logout")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </aside>

        <div className="md:w-3/4 space-y-4">
          {renderAccountCard("desktop-profile")}
          {renderSecurityCard()}
        </div>
      </div>

      {/* 退出登录确认弹窗（替代原生 confirm()） */}
      <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>{t("auth.logout")}</DialogTitle>
            <DialogDescription>{t("profile.logoutConfirm")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setLogoutDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="destructive" onClick={handleConfirmLogout}>
              {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </StorefrontPageLayout>
  )
}
