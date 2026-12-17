/**
 * 修改时间：2026-12-14 17:10:00 +08:00
 * 修改内容：重塑为深海蓝与酒红品牌语义视觉，补充遮罩点击与 Escape 键关闭。
 * 修改模型：Gemini
 */

"use client"

// 2026-04-13: 更新为使用 next-intl 国际化
// 2026-12-14: 重塑为品牌极简设计系统，支持遮罩与 Esc 关闭

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Gift, X } from "lucide-react"
import { useTranslations } from "next-intl"

interface WelcomeModalProps {
  onClose: () => void
  onClaim: (couponCode: string) => void
}

/**
 * 新人欢迎优惠弹窗
 * @description 使用深海蓝与酒红品牌语义色，支持点击遮罩和 Esc 键关闭
 */
export function WelcomeModal({ onClose, onClaim }: WelcomeModalProps) {
  const t = useTranslations("welcome")
  const commonT = useTranslations("common")

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const handleClaim = () => {
    const couponCode = "NEWUSER5"
    localStorage.setItem("solo_new_user_coupon", couponCode)
    localStorage.setItem("solo_coupon_claimed", "true")
    onClaim(couponCode)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl animate-in fade-in zoom-in duration-300"
        onClick={(event) => event.stopPropagation()}
      >
        {/* 关闭按钮 */}
        <button
          type="button"
          onClick={onClose}
          aria-label={commonT("close") || "Close"}
          className="absolute top-3.5 right-3.5 z-10 grid size-8 min-h-0 min-w-0 place-items-center rounded-full text-brand-foreground/80 transition-colors hover:bg-white/15 hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* 顶部品牌区 */}
        <div className="bg-brand px-6 pt-9 pb-6 text-center text-brand-foreground">
          <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full border border-white/20 bg-white/10">
            <Gift className="h-6 w-6 text-brand-foreground" aria-hidden="true" />
          </div>
          <h2 id="welcome-modal-title" className="text-xl font-bold tracking-tight">
            {t("title")}
          </h2>
        </div>

        {/* 内容区 */}
        <div className="p-6 text-center">
          <div className="mb-2 text-4xl font-black tabular-nums text-price">$5 OFF</div>
          <p className="mb-5 text-sm text-muted-foreground">
            {t("description")}
          </p>

          <div className="mb-5 rounded-xl border border-dashed border-border bg-muted/60 p-3">
            <div className="mb-1 text-xs text-muted-foreground">
              {t("couponCode")}
            </div>
            <div className="font-mono text-lg font-bold tracking-wider text-foreground">
              NEWUSER5
            </div>
          </div>

          <Button
            onClick={handleClaim}
            className="h-12 w-full rounded-xl bg-brand text-base font-bold text-brand-foreground shadow-sm transition-colors hover:bg-brand-hover"
          >
            {t("claimNow")}
          </Button>

          <p className="mt-4 text-xs text-muted-foreground">
            {t("validity")}
          </p>
        </div>
      </div>
    </div>
  )
}
