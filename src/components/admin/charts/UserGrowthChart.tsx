/**
 * 修改时间：2026-12-15 11:30:00 +08:00
 * 修改内容：移除 Math.random 伪随机数据生成，未传入真实数据时改用确定性示例数据并显式展示示例数据徽章。
 * 修改模型：Gemini
 */

"use client"

import { useMemo } from "react"
import { AreaChart } from "@tremor/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useTranslations, useLocale } from "next-intl"

interface UserGrowthData {
  date: string
  newUsers: number
  activeUsers: number
}

interface UserGrowthChartProps {
  data?: UserGrowthData[]
  loading?: boolean
}

const SAMPLE_USER_GROWTH: UserGrowthData[] = [
  { date: "D-14", newUsers: 24, activeUsers: 148 },
  { date: "D-12", newUsers: 31, activeUsers: 162 },
  { date: "D-10", newUsers: 28, activeUsers: 171 },
  { date: "D-8", newUsers: 36, activeUsers: 185 },
  { date: "D-6", newUsers: 42, activeUsers: 196 },
  { date: "D-4", newUsers: 39, activeUsers: 210 },
  { date: "D-2", newUsers: 47, activeUsers: 228 },
  { date: "Today", newUsers: 52, activeUsers: 244 },
]

export function UserGrowthChart({ data: propData, loading: propLoading = false }: UserGrowthChartProps) {
  const t = useTranslations("admin.charts.userGrowth")
  const tAdmin = useTranslations("admin")
  const locale = useLocale()
  const isZh = locale === "zh"

  const hasRealData = Boolean(propData && propData.length > 0)
  const data = useMemo<UserGrowthData[]>(
    () => (hasRealData ? propData! : SAMPLE_USER_GROWTH),
    [hasRealData, propData]
  )

  const chartData = data.map((d) => ({
    date: d.date,
    [t("newUsers")]: d.newUsers,
    [t("activeUsers")]: d.activeUsers,
  }))

  const totalNewUsers = data.reduce((sum, d) => sum + d.newUsers, 0)
  const avgActiveUsers =
    data.length > 0
      ? Math.round(data.reduce((sum, d) => sum + d.activeUsers, 0) / data.length)
      : 0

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
          <div className="flex h-[250px] items-center justify-center">
            <div className="text-muted-foreground">{tAdmin("loading")}</div>
          </div>
        ) : (
          <>
            <AreaChart
              className="mt-4 h-[250px]"
              data={chartData}
              index="date"
              categories={[t("newUsers"), t("activeUsers")]}
              colors={["cyan", "blue"]}
              yAxisWidth={48}
              showLegend={true}
              showAnimation={true}
            />
            <div className="mt-4 grid grid-cols-2 gap-4 border-t pt-4">
              <div className="text-center">
                <div className="text-2xl font-bold tabular-nums">{totalNewUsers.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">{t("totalNewUsers")}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold tabular-nums">{avgActiveUsers.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">{t("avgActiveUsers")}</div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
