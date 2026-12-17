/**
 * 修改时间：2026-12-16 15:45:00 +08:00
 * 修改内容：适配移动端页头换行、2×2 选项卡网格与单列自适应店铺配置表单。
 * 修改模型：Gemini
 */

// 2026-04-13: 更新为使用 next-intl 国际化

"use client"

import { useEffect, useState } from "react"
import { Settings, Bell, Key, Globe, Save, RefreshCw, Timer, Info } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useTranslations, useLocale } from "next-intl"
import { useRouter, usePathname } from "@/i18n/navigation"
import { AuthEmailWorkerPanel } from "@/components/admin/AuthEmailWorkerPanel"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"

const SETTINGS_PREVIEW_STORAGE_KEY = "solo:admin:settings-preview"

export default function SettingsPage() {
  const t = useTranslations('admin')
  const locale = useLocale()
  const isZh = locale === "zh"
  const router = useRouter()
  const pathname = usePathname()

  // 基本设置
  const [storeSettings, setStoreSettings] = useState({
    storeName: "SoloSales",
    storeEmail: "contact@solosales.com",
    storePhone: "+1 234 567 890",
    currency: "USD",
    timezone: "America/New_York",
  })

  // 通知设置
  const [notificationSettings, setNotificationSettings] = useState({
    emailOrderConfirm: true,
    emailOrderShipped: true,
    emailLowStock: true,
    emailNewCustomer: false,
    pushNewOrder: true,
    pushLowStock: true,
  })

  // API 设置
  const [apiSettings, setApiSettings] = useState({
    openaiKey: "",
    stripeKey: "",
  })

  // 保存状态 & 当前激活选项卡
  const [activeTab, setActiveTab] = useState("general")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // 从本地预览存储恢复基础与通知配置（API 密钥不落明文存储）
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_PREVIEW_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as {
        storeSettings?: typeof storeSettings
        notificationSettings?: typeof notificationSettings
      }
      if (parsed.storeSettings) {
        setStoreSettings((prev) => ({ ...prev, ...parsed.storeSettings }))
      }
      if (parsed.notificationSettings) {
        setNotificationSettings((prev) => ({ ...prev, ...parsed.notificationSettings }))
      }
    } catch {
      // 忽略损坏的本地预览数据
    }
  }, [])

  // 保存本地预览设置并给出明确范围反馈
  const handleSave = async () => {
    setSaving(true)
    setSaved(false)

    try {
      window.localStorage.setItem(
        SETTINGS_PREVIEW_STORAGE_KEY,
        JSON.stringify({
          storeSettings,
          notificationSettings,
        })
      )
      setSaved(true)
      toast.success(
        isZh
          ? "已保存到本地浏览器预览（API 密钥不落明文存储，服务端配置接入后生效）"
          : "Saved to local browser preview (API keys are not persisted in plain text)"
      )
      setTimeout(() => setSaved(false), 3000)
    } catch {
      toast.error(isZh ? "本地保存失败，请检查浏览器存储权限" : "Failed to save local preview")
    } finally {
      setSaving(false)
    }
  }

  // 切换语言时只替换 locale，保留当前设置页路径，避免用户离开当前配置上下文。
  const handleLanguageChange = (newLanguage: "zh" | "en") => {
    router.push(pathname, { locale: newLanguage })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
        <AdminPageHeader
          icon={Settings}
          title={t("settings")}
          actions={
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  {t("saving")}
                </>
              ) : saved ? (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {t("saved")}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {t("saveSettings")}
                </>
              )}
            </Button>
          }
        />

        {/* 本地预览范围说明横幅 */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3.5 text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-foreground/90">
            {isZh
              ? "演示预览提示：商店基本设置与通知偏好当前保存在本地浏览器，API 密钥不落明文存储；「任务调度」选项卡已连接真实后端服务。"
              : "Local preview notice: Store info and notification preferences are stored in your browser. API keys are not stored in plain text. The Scheduler tab is connected to the live backend."}
          </p>
        </div>

        {/* 设置选项卡 */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(String(value))}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 gap-1 p-1 group-data-horizontal/tabs:h-auto sm:grid-cols-4 sm:group-data-horizontal/tabs:h-9">
            <TabsTrigger value="general" className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              {t("general")}
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              {t("notifications")}
            </TabsTrigger>
            <TabsTrigger value="api" className="flex items-center gap-2">
              <Key className="w-4 h-4" />
              {t("apiConfig")}
            </TabsTrigger>
            <TabsTrigger value="scheduler" className="flex items-center gap-2">
              <Timer className="w-4 h-4" />
              {isZh ? "任务调度" : "Scheduler"}
            </TabsTrigger>
          </TabsList>

          {/* 基本设置 */}
          <TabsContent value="general" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t("storeInformation")}</CardTitle>
                <CardDescription>
                  {t("configureStoreBasicInfo")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="storeName">{t("storeName")}</Label>
                    <Input
                      id="storeName"
                      value={storeSettings.storeName}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, storeName: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="storeEmail">{t("contactEmail")}</Label>
                    <Input
                      id="storeEmail"
                      type="email"
                      value={storeSettings.storeEmail}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, storeEmail: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="storePhone">{t("phoneNumber")}</Label>
                    <Input
                      id="storePhone"
                      value={storeSettings.storePhone}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, storePhone: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currency">{t("currency")}</Label>
                    <select
                      id="currency"
                      value={storeSettings.currency}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, currency: e.target.value }))
                      }
                      className="w-full px-3 py-2 border rounded-md bg-background"
                    >
                      <option value="USD">USD - US Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                      <option value="CNY">CNY - Chinese Yuan</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">{t("timezone")}</Label>
                  <select
                    id="timezone"
                    value={storeSettings.timezone}
                    onChange={(e) =>
                      setStoreSettings((prev) => ({ ...prev, timezone: e.target.value }))
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                    <option value="Europe/London">London (GMT)</option>
                    <option value="Asia/Shanghai">Shanghai (CST)</option>
                    <option value="Asia/Tokyo">Tokyo (JST)</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("languageSettings")}</CardTitle>
                <CardDescription>
                  {t("selectStoreDefaultLanguage")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  <Button
                    variant={locale === "zh" ? "default" : "outline"}
                    onClick={() => handleLanguageChange("zh")}
                  >
                    中文
                  </Button>
                  <Button
                    variant={locale === "en" ? "default" : "outline"}
                    onClick={() => handleLanguageChange("en")}
                  >
                    English
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 通知设置 */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t("emailNotifications")}</CardTitle>
                <CardDescription>
                  {t("configureEmailNotificationTriggers")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">
                      {t("orderConfirmationEmail")}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t("sendConfirmationWhenOrderIsPlaced")}
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.emailOrderConfirm}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        emailOrderConfirm: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">
                      {t("shippingNotificationEmail")}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t("sendTrackingInfoWhenOrderShips")}
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.emailOrderShipped}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        emailOrderShipped: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">
                      {t("lowStockAlert")}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t("alertWhenStockFallsBelowThreshold")}
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.emailLowStock}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        emailLowStock: checked,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">
                      {t("newCustomerRegistration")}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t("notifyWhenNewUserRegisters")}
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.emailNewCustomer}
                    onCheckedChange={(checked) =>
                      setNotificationSettings((prev) => ({
                        ...prev,
                        emailNewCustomer: checked,
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API 配置 */}
          <TabsContent value="api" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t("apiKeyConfiguration")}</CardTitle>
                <CardDescription>
                  {t("configureApiKeysForThirdPartyServices")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium">1688</p>
                  <p className="text-xs text-muted-foreground">
                    {t("usedForWholesaleProductImport")}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="openaiKey">OpenAI {t("apiKey")}</Label>
                  <PasswordInput
                    id="openaiKey"
                    placeholder={t("enterOpenaiApiKey")}
                    value={apiSettings.openaiKey}
                    onChange={(e) =>
                      setApiSettings((prev) => ({ ...prev, openaiKey: e.target.value }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("usedForAiCustomerService")}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stripeKey">Stripe {t("apiKey")}</Label>
                  <PasswordInput
                    id="stripeKey"
                    placeholder={t("enterStripeApiKey")}
                    value={apiSettings.stripeKey}
                    onChange={(e) =>
                      setApiSettings((prev) => ({ ...prev, stripeKey: e.target.value }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("usedForPaymentProcessing")}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="scheduler" className="space-y-6">
            <AuthEmailWorkerPanel />
          </TabsContent>
        </Tabs>
      </div>
  )
}
