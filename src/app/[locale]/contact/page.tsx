/**
 * 修改时间：2026-12-16 17:25:00 +08:00
 * 修改内容：使用 StorefrontPageLayout 包裹联系我们页面，补齐顶栏底栏并国际化工作时间文案。
 * 修改模型：Gemini
 */
import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Mail, MapPin, Phone, Clock } from "lucide-react"
import { StorefrontPageLayout } from "@/components/storefront/StorefrontPageLayout"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contact")
  return {
    title: t("title"),
    description: t("description"),
  }
}

export default async function ContactPage() {
  const t = await getTranslations("contact")

  return (
    <StorefrontPageLayout title={t("title")} showBack backHref="/" showFooter>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <h1 className="text-3xl font-bold mb-6">{t("title")}</h1>
        <p className="text-muted-foreground leading-relaxed mb-8">
          {t("intro")}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="flex items-start gap-4 p-6 border rounded-lg bg-card">
            <Mail className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">{t("email")}</h3>
              <p className="text-muted-foreground text-sm">support@solosales.com</p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-6 border rounded-lg bg-card">
            <Phone className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">{t("phone")}</h3>
              <p className="text-muted-foreground text-sm">+1 (555) 123-4567</p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-6 border rounded-lg bg-card">
            <MapPin className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">{t("address")}</h3>
              <p className="text-muted-foreground text-sm">123 Commerce St, Suite 100, New York, NY 10001</p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-6 border rounded-lg bg-card">
            <Clock className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold mb-1">{t("hours")}</h3>
              <p className="text-muted-foreground text-sm">{t("hoursDetail")}</p>
            </div>
          </div>
        </div>
      </div>
    </StorefrontPageLayout>
  )
}
