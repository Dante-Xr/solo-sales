/**
 * ============================================
 * 优惠券输入组件 (v0.5.5)
 * ============================================
 * 功能说明：
 *   - 优惠券码输入
 *   - 优惠券校验和应用
 * ============================================
 */

/**
 * 修改时间：2026-12-16 17:05:00 +08:00
 * 修改内容：接入 useLocale 与 useSession，修复中文站默认英文与硬编码 guest userId 问题。
 * 修改模型：Gemini
 */
"use client"

import { useState } from "react"
import { useLocale } from "next-intl"
import { useSession } from "@/lib/auth-client"
import { useCartStore } from "@/stores/useCartStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tag, CheckCircle, XCircle, Loader2 } from "lucide-react"

interface CouponInputProps {
  onApply?: (coupon: unknown, discount: number) => void
  onRemove?: () => void
  isZh?: boolean
}

export function CouponInput({ onApply, onRemove, isZh }: CouponInputProps) {
  const locale = useLocale()
  const { data: session } = useSession()
  const resolvedIsZh = isZh ?? locale === "zh"
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string
    name: string
    discount: number
  } | null>(null)

  const { cartTotal } = useCartStore()

  const handleApply = async () => {
    if (!code.trim()) {
      setError(resolvedIsZh ? "请输入优惠券码" : "Please enter coupon code")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          cartTotal,
          userId: session?.user?.id || "guest",
        }),
      })

      const result = await response.json()

      if (result.data?.valid) {
        setAppliedCoupon({
          code: result.data.coupon.code,
          name: result.data.coupon.name,
          discount: result.data.discount,
        })
        onApply?.(result.data.coupon, result.data.discount)
      } else {
        setError(result.data?.error || (resolvedIsZh ? "优惠券无效" : "Invalid coupon"))
      }
    } catch {
      setError(resolvedIsZh ? "校验失败，请重试" : "Validation failed, please retry")
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = () => {
    setCode("")
    setAppliedCoupon(null)
    setError(null)
    onRemove?.()
  }

  if (appliedCoupon) {
    return (
      <Card className="border-success/20 bg-success/10">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle size={18} className="text-success" />
              <div>
                <p className="font-medium text-success">{appliedCoupon.name}</p>
                <p className="text-sm text-success">
                  -{appliedCoupon.discount.toFixed(2)}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleRemove}>
              <XCircle size={16} className="mr-1" />
              {resolvedIsZh ? "移除" : "Remove"}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={resolvedIsZh ? "输入优惠券码" : "Enter coupon code"}
            className="pl-9 font-mono"
            disabled={loading}
          />
        </div>
        <Button onClick={handleApply} disabled={loading || !code.trim()}>
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : resolvedIsZh ? (
            "应用"
          ) : (
            "Apply"
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}