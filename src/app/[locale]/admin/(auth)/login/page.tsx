/**
 * 修改时间：2026-05-02 21:02:01 +08:00
 * 修改内容：兼容管理员登录标准错误响应，避免结构化 error 直接渲染到页面。
 * 修改模型：gpt-5.5
 *
 * ============================================
 * 管理员登录页面
 * ============================================
 * 功能说明：
 *   - 管理员身份验证
 *   - 记住登录
 *   - 错误提示
 * ============================================
 * 2026-04-13: 迁移到 next-intl 国际化方案
 */

"use client"

import { useId, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { Link } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Loader2, Lock, Mail, AlertCircle } from "lucide-react"
import { useTranslations } from "next-intl"

function getApiErrorMessage(result: { error?: unknown }, fallback: string): string {
  // 登录接口已标准化为 { error: { message } }，这里保留旧字符串错误兼容。
  if (typeof result.error === "string") {
    return result.error
  }

  if (
    result.error &&
    typeof result.error === "object" &&
    "message" in result.error &&
    typeof result.error.message === "string"
  ) {
    return result.error.message
  }

  return fallback
}

export default function AdminLoginPage() {
  const detailId = useId()
  const router = useRouter()
  const t = useTranslations('admin.login')

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [errorDetail, setErrorDetail] = useState("")
  const [detailOpen, setDetailOpen] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setErrorDetail("")
    setDetailOpen(false)
    setLoading(true)

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      })

      const result = await response.json()

      if (result.success) {
        router.push("/admin")
      } else {
        setError(getApiErrorMessage(result, t('loginFailed')))
        const retry = response.headers.get("Retry-After")
        const seconds = retry ? (/^\d+$/.test(retry) ? Number(retry) : Math.ceil((Date.parse(retry) - Date.now()) / 1000)) : NaN
        setErrorDetail(response.status === 429
          ? (Number.isFinite(seconds) && seconds > 0
            ? t("rateLimitDetail", { seconds: Math.ceil(seconds) })
            : t("rateLimitDetailUnknown"))
          : response.status === 401 || response.status === 403
            ? t("credentialsDetail")
            : t("serviceDetail"))
      }
    } catch {
      setError(t('networkError'))
      setErrorDetail(t('networkDetail'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-900 dark:to-zinc-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">SoloSales</h1>
          <p className="text-muted-foreground mt-2">
            {t('adminDashboard')}
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl text-center">
              {t('adminLogin')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div role="alert" className="flex items-center gap-0 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <span className="relative shrink-0" onMouseEnter={() => setDetailOpen(true)} onMouseLeave={() => setDetailOpen(false)}>
                    <button
                      type="button"
                      aria-label={t("errorDetails")}
                      aria-describedby={detailId}
                      onClick={() => setDetailOpen(true)}
                      onFocus={() => setDetailOpen(true)}
                      onBlur={() => setDetailOpen(false)}
                      onKeyDown={(event) => { if (event.key === "Escape") setDetailOpen(false) }}
                      className="block rounded-sm cursor-help focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <AlertCircle aria-hidden="true" className="w-4 h-4" />
                    </button>
                    <span
                      id={detailId}
                      role="tooltip"
                      hidden={!detailOpen}
                      className="absolute left-0 top-full z-50 mt-2 w-64 max-w-[70vw] rounded-md border border-border bg-popover p-3 text-xs leading-relaxed text-popover-foreground shadow-md"
                    >
                      {errorDetail}
                    </span>
                  </span>
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">
                  {t('adminEmail')}
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">
                  {t('password')}
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <PasswordInput
                    id="password"
                    placeholder="********"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  id="remember"
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-input w-4 h-4"
                />
                <Label htmlFor="remember" className="ml-2 text-sm cursor-pointer">
                  {t('rememberLogin')}
                </Label>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('loggingIn')}
                  </>
                ) : (
                  <>{t('login')}</>
                )}
              </Button>
              <Link href="/admin/reset-password" className="block text-right text-sm text-primary hover:underline">忘记密码？</Link>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
