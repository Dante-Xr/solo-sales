/**
 * ============================================
 * 信任元素组件 (v0.5.0)
 * ============================================
 * 功能说明：
 *   - 展示安全支付徽章
 *   - 展示配送信息
 *   - 展示退换货政策
 *   - 增强用户购买信心
 * ============================================
 */

/**
 * 修改时间：2026-12-17 09:12:00 +08:00
 * 修改内容：将服务保障气泡改造为 auto-rows-fr 等宽等高响应式网格，统一 4 个气泡尺寸并在各类视口缩放下保持对齐不乱。
 * 修改模型：Gemini
 */
"use client"

import { ShieldCheck, Truck, RotateCcw, Lock, Globe } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { useLocale } from "next-intl"

interface TrustBadge {
  icon: React.ReactNode
  title: string
  description: string
  color: "green" | "blue" | "purple" | "orange"
}

/**
 * 默认信任徽章列表（与首页/FAQ 口径统一）
 */
function getDefaultBadges(isZh: boolean): TrustBadge[] {
  return [
    {
      icon: <ShieldCheck size={24} />,
      title: isZh ? "安全支付" : "Secure Payment",
      description: isZh ? "SSL 加密，保障交易安全" : "SSL encrypted checkout",
      color: "green",
    },
    {
      icon: <Truck size={24} />,
      title: isZh ? "快速配送" : "Fast Shipping",
      description: isZh ? "国内3-5天 / 国际7-14工作日" : "3-5 domestic / 7-14 intl days",
      color: "blue",
    },
    {
      icon: <RotateCcw size={24} />,
      title: isZh ? "7天无理由退货" : "7-Day Returns",
      description: isZh ? "原包装完好即可退换" : "Hassle-free returns within 7 days",
      color: "purple",
    },
    {
      icon: <Lock size={24} />,
      title: isZh ? "数据保护" : "Privacy Protection",
      description: isZh ? "GDPR 合规，您的隐私安全" : "GDPR compliant data security",
      color: "orange",
    },
  ]
}

/**
 * 信任徽章颜色映射
 * 修改时间：2026-06-27 04:00:00 +08:00
 * 修改内容：将硬编码颜色映射到主题变量，提升品牌一致性
 * 修改依据：UI设计师专家建议 - P0优先级
 */
const colorStyles = {
  green: "bg-success/10 text-success border-success/20",
  blue: "bg-brand/10 text-brand border-brand/20",
  purple: "bg-info/10 text-info border-info/20",
  orange: "bg-warning/10 text-warning border-warning/20",
}

interface TrustBadgesProps {
  /** 徽章列表，为空使用默认 */
  badges?: TrustBadge[]
  /** 展示模式 */
  variant?: "grid" | "row" | "compact"
  /** 自定义样式 */
  className?: string
}

/**
 * 信任徽章组件
 */
export function TrustBadges({
  badges,
  variant = "grid",
  className = "",
}: TrustBadgesProps) {
  const locale = useLocale()
  const resolvedBadges = badges ?? getDefaultBadges(locale === "zh")

  if (variant === "row") {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-3 ${className}`}>
        {resolvedBadges.map((badge, index) => (
          <div
            key={index}
            className={`flex h-full min-h-[60px] items-center gap-2.5 px-3.5 py-2.5 rounded-xl border ${colorStyles[badge.color]}`}
          >
            <div className="shrink-0">{badge.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{badge.title}</p>
              <p className="text-xs opacity-80 leading-snug mt-0.5">{badge.description}</p>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (variant === "compact") {
    return (
      <div className={`flex flex-wrap gap-2 ${className}`}>
        {resolvedBadges.map((badge, index) => (
          <div
            key={index}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs ${colorStyles[badge.color]}`}
          >
            {badge.icon}
            <span className="font-medium">{badge.title}</span>
          </div>
        ))}
      </div>
    )
  }

  // 默认 grid 模式 - 移动端横向滚动，PC端网格
  return (
    <div className={`flex overflow-x-auto gap-3 md:grid md:grid-cols-4 pb-2 md:pb-0 snap-x snap-mandatory scrollbar-hide ${className}`}>
      {resolvedBadges.map((badge, index) => (
        <div
          key={index}
          className={`flex flex-col items-center text-center p-4 rounded-lg border min-w-[140px] md:min-w-0 snap-start shrink-0 md:shrink ${colorStyles[badge.color]}`}
        >
          <div className="mb-2">{badge.icon}</div>
          <p className="text-sm font-semibold">{badge.title}</p>
          <p className="text-xs opacity-80 mt-1">{badge.description}</p>
        </div>
      ))}
    </div>
  )
}

/**
 * 支付方式展示组件
 */
export function PaymentMethods({
  showLabels = true,
  className = "",
}: {
  showLabels?: boolean
  className?: string
}) {
  const locale = useLocale()
  const payments = [
    { name: "Visa", icon: "💳" },
    { name: "Mastercard", icon: "💳" },
    { name: "Stripe", icon: "💳" },
    { name: "Apple Pay", icon: "🍎" },
    { name: "American Express", icon: "💳" },
  ]

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {showLabels && (
        <span className="text-xs text-muted-foreground">
          {locale === "zh" ? "安全支付:" : "Secure Payment:"}
        </span>
      )}
      {payments.map((payment, index) => (
        <div
          key={index}
          className="px-2 py-1 bg-muted rounded text-xs font-medium"
        >
          {payment.icon} {payment.name}
        </div>
      ))}
    </div>
  )
}

/**
 * 安全认证徽章组件
 */
export function SecurityBadge({ className = "" }: { className?: string }) {
  const locale = useLocale()
  const isZh = locale === "zh"
  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm text-muted-foreground ${className}`}>
      <span className="inline-flex items-center gap-1.5">
        <ShieldCheck size={16} className="shrink-0 text-success" />
        <span>{isZh ? "受 SSL 加密保护" : "SSL Encrypted"}</span>
      </span>
      <span aria-hidden="true">•</span>
      <span className="inline-flex items-center gap-1.5">
        <Globe size={16} className="shrink-0 text-brand" />
        <span>{isZh ? "符合 GDPR 标准" : "GDPR Compliant"}</span>
      </span>
    </div>
  )
}

/**
 * 完整信任栏组件 (用于商品详情页)
 */
export function TrustBar({
  showPayment = true,
  className = "",
}: {
  showPayment?: boolean
  className?: string
}) {
  const locale = useLocale()
  const resolvedBadges = getDefaultBadges(locale === "zh")

  return (
    <Card className={className}>
      <CardContent className="@container p-3 md:p-4">
        <div className="space-y-3 md:space-y-4">
          {/* 服务保障标识：基于容器宽度的 auto-rows-fr 等宽等高网格，4 个气泡始终尺寸一致 */}
          <div
            data-testid="trust-badges-grid"
            className="grid grid-cols-1 @[340px]:grid-cols-2 auto-rows-fr gap-2.5 sm:gap-3"
          >
            {resolvedBadges.map((badge, index) => (
              <div
                key={index}
                className={`flex h-full min-h-[60px] items-center gap-2.5 rounded-xl border px-3 py-2.5 ${colorStyles[badge.color]}`}
              >
                <div className="shrink-0">{badge.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold leading-snug">{badge.title}</p>
                  <p className="text-[11px] sm:text-xs opacity-80 leading-snug mt-0.5">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 分隔线 */}
          {showPayment && <div className="border-t" />}

          {/* 支付方式 */}
          {showPayment && (
            <div className="pt-1 md:pt-2">
              <PaymentMethods showLabels />
            </div>
          )}

          {/* 安全认证 */}
          <div className="pt-2 md:pt-3 border-t">
            <SecurityBadge />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
