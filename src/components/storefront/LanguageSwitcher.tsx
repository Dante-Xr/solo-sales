/**
 * ============================================
 * 语言切换组件 (Phase 4 国际化升级)
 * ============================================
 * 功能说明：
 *   - 切换中英文语言
 *   - 自动处理 URL 中的语言前缀
 *   - 保持当前页面路径
 * ============================================
 */

/**
 * 修改时间：2026-12-16 17:15:00 +08:00
 * 修改内容：语言切换保留查询参数、改用 router.replace 提升动态路由切换稳定性，补充 aria-label 与 Esc 关闭支持。
 * 修改模型：Gemini
 */
"use client"

import { useState, useRef, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { usePathname, useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Globe, Check } from "lucide-react"

const LANGUAGES = [
  { code: "zh" as const, label: "中文" },
  { code: "en" as const, label: "English" },
]

export function LanguageSwitcher() {
  const locale = useLocale()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
      document.addEventListener("keydown", handleKeyDown)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const handleSelect = (newLocale: string) => {
    setIsOpen(false)
    if (newLocale === locale) return
    const query = searchParams.toString()
    const targetPath = query ? `${pathname}?${query}` : pathname
    router.replace(targetPath, { locale: newLocale as "zh" | "en" })
  }

  return (
    <div className="relative" ref={menuRef}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="w-9 h-9"
        onClick={() => setIsOpen(!isOpen)}
        title={locale === "zh" ? "Switch to English" : "切换到中文"}
        aria-label={locale === "zh" ? "切换语言" : "Switch language"}
        aria-expanded={isOpen}
      >
        <Globe className="w-4 h-4 text-foreground" />
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 min-w-[120px] bg-popover border border-border rounded-lg shadow-lg z-50 py-1 animate-in fade-in-0 zoom-in-95">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleSelect(lang.code)}
              className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-accent transition-colors text-foreground"
            >
              <span>{lang.label}</span>
              {locale === lang.code && (
                <Check className="w-4 h-4 text-primary" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
