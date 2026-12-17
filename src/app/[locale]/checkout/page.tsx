/**
 * 修改时间：2026-12-16 16:52:00 +08:00
 * 修改内容：新增独立结账引导路由，自动跳转至购物车并唤起结账弹窗，避免直接访问 /checkout 出现 404。
 * 修改模型：Gemini
 */
"use client"

import { useEffect } from "react"
import { useRouter } from "@/i18n/navigation"
import { Loader2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { StorefrontPageLayout } from "@/components/storefront/StorefrontPageLayout"

export default function CheckoutRedirectPage() {
  const router = useRouter()
  const t = useTranslations()

  useEffect(() => {
    router.replace("/cart?checkout=1")
  }, [router])

  return (
    <StorefrontPageLayout title={t("checkout.title")} showBack>
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-sm">{t("common.loading")}</p>
      </div>
    </StorefrontPageLayout>
  )
}
