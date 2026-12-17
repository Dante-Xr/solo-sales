/**
 * 修改时间：2026-12-15 11:30:00 +08:00
 * 修改内容：移除 Math.random 伪随机数据生成，未传入真实数据时改用确定性示例数据并显式展示示例数据徽章。
 * 修改模型：Gemini
 */

"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useTranslations, useLocale } from "next-intl"

interface FunnelStep {
  key: string
  value: number
}

interface ConversionFunnelProps {
  data?: FunnelStep[]
  loading?: boolean
}

const FUNNEL_COLORS = [
  "bg-blue-500",
  "bg-violet-500",
  "bg-green-500",
  "bg-amber-500",
  "bg-rose-500",
]

const SAMPLE_FUNNEL_STEPS: FunnelStep[] = [
  { key: "visit", value: 4800 },
  { key: "productView", value: 2640 },
  { key: "addToCart", value: 920 },
  { key: "checkout", value: 380 },
  { key: "payment", value: 195 },
]

export function ConversionFunnel({ data: propData, loading: propLoading = false }: ConversionFunnelProps) {
  const t = useTranslations("admin.charts.funnel")
  const tAdmin = useTranslations("admin")
  const locale = useLocale()
  const isZh = locale === "zh"

  const hasRealData = Boolean(propData && propData.length > 0)
  const data = useMemo<FunnelStep[]>(
    () => (hasRealData ? propData! : SAMPLE_FUNNEL_STEPS),
    [hasRealData, propData]
  )

  const getStepLabel = (key: string): string => {
    const labels: Record<string, string> = {
      visit: t("visit"),
      productView: t("productView"),
      addToCart: t("addToCart"),
      checkout: t("checkout"),
      payment: t("payment"),
    }
    return labels[key] || key
  }

  const maxValue = data.length > 0 ? data[0].value : 1

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">{t("title")}</CardTitle>
          {!hasRealData && (
            <Badge variant="outline" className="border-warning/50 text-xs text-warning">
              {isZh ? "示例数据" : "Sample Data"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {propLoading ? (
          <div className="flex h-[300px] items-center justify-center">
            <div className="text-muted-foreground">{tAdmin("loading")}</div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {data.map((step, index) => {
              const widthPercent = Math.max((step.value / maxValue) * 100, 15)
              const conversionRate =
                index > 0 && data[index - 1].value > 0
                  ? ((step.value / data[index - 1].value) * 100).toFixed(1)
                  : null
              const overallRate =
                index > 0 && data[0].value > 0
                  ? ((step.value / data[0].value) * 100).toFixed(1)
                  : null

              return (
                <div key={step.key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{getStepLabel(step.key)}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold tabular-nums">{step.value.toLocaleString()}</span>
                      {conversionRate && (
                        <span className="text-xs text-muted-foreground">({conversionRate}%)</span>
                      )}
                    </div>
                  </div>
                  <div className="relative h-8 overflow-hidden rounded bg-muted">
                    <div
                      className={`h-full ${FUNNEL_COLORS[index % FUNNEL_COLORS.length]} rounded transition-all duration-500`}
                      style={{ width: `${widthPercent}%`, margin: "0 auto" }}
                    />
                  </div>
                  {overallRate && (
                    <div className="text-right text-xs text-muted-foreground">
                      {t("overallRate")}: {overallRate}%
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
