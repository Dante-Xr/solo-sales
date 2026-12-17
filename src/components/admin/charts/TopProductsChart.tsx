/**
 * 修改时间：2026-12-15 11:30:00 +08:00
 * 修改内容：移除 Math.random 伪随机数据生成，未传入真实数据时改用确定性示例数据并显式展示示例数据徽章。
 * 修改模型：Gemini
 */

"use client"

import { useState, useMemo } from "react"
import { BarChart } from "@tremor/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useTranslations, useLocale } from "next-intl"

interface TopProduct {
  name: string
  revenue: number
  quantity: number
}

type SortBy = "revenue" | "quantity"

interface TopProductsChartProps {
  data?: TopProduct[]
  loading?: boolean
}

const SAMPLE_TOP_PRODUCTS_ZH: TopProduct[] = [
  { name: "智能手表", revenue: 4820, quantity: 165 },
  { name: "无线耳机", revenue: 4290, quantity: 192 },
  { name: "充电宝", revenue: 3560, quantity: 148 },
  { name: "蓝牙音箱", revenue: 3120, quantity: 134 },
  { name: "机械键盘", revenue: 2890, quantity: 96 },
  { name: "手机壳", revenue: 2340, quantity: 210 },
  { name: "平板支架", revenue: 1980, quantity: 112 },
  { name: "数据线", revenue: 1640, quantity: 185 },
]

const SAMPLE_TOP_PRODUCTS_EN: TopProduct[] = [
  { name: "Smart Watch", revenue: 4820, quantity: 165 },
  { name: "Wireless Earbuds", revenue: 4290, quantity: 192 },
  { name: "Power Bank", revenue: 3560, quantity: 148 },
  { name: "BT Speaker", revenue: 3120, quantity: 134 },
  { name: "Keyboard", revenue: 2890, quantity: 96 },
  { name: "Phone Case", revenue: 2340, quantity: 210 },
  { name: "Tablet Stand", revenue: 1980, quantity: 112 },
  { name: "USB Cable", revenue: 1640, quantity: 185 },
]

export function TopProductsChart({ data: propData, loading: propLoading = false }: TopProductsChartProps) {
  const t = useTranslations("admin.charts.topProducts")
  const tAdmin = useTranslations("admin")
  const locale = useLocale()
  const isZh = locale === "zh"
  const [sortBy, setSortBy] = useState<SortBy>("revenue")

  const hasRealData = Boolean(propData && propData.length > 0)
  const data = useMemo<TopProduct[]>(
    () => (hasRealData ? propData! : isZh ? SAMPLE_TOP_PRODUCTS_ZH : SAMPLE_TOP_PRODUCTS_EN),
    [hasRealData, propData, isZh]
  )

  const chartData = useMemo(() => {
    const sorted = [...data].sort((a, b) => b[sortBy] - a[sortBy])
    return sorted.slice(0, 10).map((item) => ({
      name: item.name.length > 12 ? item.name.slice(0, 12) + "..." : item.name,
      [t("revenue")]: item.revenue,
      [t("quantity")]: item.quantity,
    }))
  }, [data, sortBy, t])

  const formatCurrency = (value: number) => `$${value.toLocaleString()}`

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg">{t("title")}</CardTitle>
            {!hasRealData && (
              <Badge variant="outline" className="border-warning/50 text-xs text-warning">
                {isZh ? "示例数据" : "Sample Data"}
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant={sortBy === "revenue" ? "default" : "outline"}
              size="sm"
              onClick={() => setSortBy("revenue")}
            >
              {t("revenue")}
            </Button>
            <Button
              variant={sortBy === "quantity" ? "default" : "outline"}
              size="sm"
              onClick={() => setSortBy("quantity")}
            >
              {t("quantity")}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {propLoading ? (
          <div className="flex h-[300px] items-center justify-center">
            <div className="text-muted-foreground">{tAdmin("loading")}</div>
          </div>
        ) : (
          <BarChart
            className="mt-4 h-[300px]"
            data={chartData}
            index="name"
            categories={[sortBy === "revenue" ? t("revenue") : t("quantity")]}
            colors={[sortBy === "revenue" ? "blue" : "violet"]}
            yAxisWidth={80}
            layout="vertical"
            valueFormatter={sortBy === "revenue" ? formatCurrency : (v) => String(v)}
            showLegend={false}
            showAnimation={true}
          />
        )}
      </CardContent>
    </Card>
  )
}
