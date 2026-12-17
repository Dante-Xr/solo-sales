/**
 * 修改时间：2026-12-15 11:30:00 +08:00
 * 修改内容：移除 Math.random 伪随机数据生成，未传入真实数据时改用确定性示例数据并显式展示示例数据徽章。
 * 修改模型：Gemini
 */

"use client"

import { useState, useMemo } from "react"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useTranslations, useLocale } from "next-intl"

interface CategoryData {
  name: string
  revenue: number
  quantity: number
}

type ViewMode = "revenue" | "quantity"

interface CategoryPieChartProps {
  data?: CategoryData[]
  loading?: boolean
}

const PIE_COLORS = ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#f43f5e", "#06b6d4"]

const SAMPLE_CATEGORIES_ZH: CategoryData[] = [
  { name: "电子产品", revenue: 9420, quantity: 310 },
  { name: "家居用品", revenue: 6850, quantity: 245 },
  { name: "服饰配件", revenue: 5120, quantity: 198 },
  { name: "美妆护肤", revenue: 4380, quantity: 162 },
  { name: "运动户外", revenue: 3290, quantity: 118 },
]

const SAMPLE_CATEGORIES_EN: CategoryData[] = [
  { name: "Electronics", revenue: 9420, quantity: 310 },
  { name: "Home & Living", revenue: 6850, quantity: 245 },
  { name: "Fashion", revenue: 5120, quantity: 198 },
  { name: "Beauty", revenue: 4380, quantity: 162 },
  { name: "Sports", revenue: 3290, quantity: 118 },
]

export function CategoryPieChart({ data: propData, loading: propLoading = false }: CategoryPieChartProps) {
  const t = useTranslations("admin.charts.categoryPie")
  const tAdmin = useTranslations("admin")
  const locale = useLocale()
  const isZh = locale === "zh"
  const [viewMode, setViewMode] = useState<ViewMode>("revenue")

  const hasRealData = Boolean(propData && propData.length > 0)
  const data = useMemo<CategoryData[]>(
    () => (hasRealData ? propData! : isZh ? SAMPLE_CATEGORIES_ZH : SAMPLE_CATEGORIES_EN),
    [hasRealData, propData, isZh]
  )

  const chartData = data.map((item) => ({
    name: item.name,
    value: item[viewMode],
  }))

  const formatValue = (value: number) => {
    if (viewMode === "revenue") return `$${value.toLocaleString()}`
    return String(value)
  }

  const total = data.reduce((sum, item) => sum + item[viewMode], 0)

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
              variant={viewMode === "revenue" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("revenue")}
            >
              {t("revenue")}
            </Button>
            <Button
              variant={viewMode === "quantity" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("quantity")}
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
          <>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart className="mt-4">
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {chartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatValue(Number(value))}
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    color: "var(--popover-foreground)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                  labelStyle={{ color: "var(--popover-foreground)", fontWeight: 600 }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 text-center text-sm text-muted-foreground">
              {t("total")}: <span className="font-semibold text-foreground">{formatValue(total)}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
