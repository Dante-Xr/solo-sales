"use client"

import { useState, type FormEvent } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { previewOffer } from "@/server/services/offer-preview"

type Preview = ReturnType<typeof previewOffer>
const fields = ["source", "name", "supplier", "variant", "cost", "minimum", "destination", "authorization"] as const

export function OfferPreview() {
  const t = useTranslations("admin.importPage.offer")
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = Object.fromEntries([...new FormData(event.currentTarget)].filter(([key]) => [...fields, "currency"].includes(key as typeof fields[number] | "currency")))
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/import/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!response.ok) {
        setError(t([401, 403].includes(response.status) ? "denied" : response.status >= 500 ? "failed" : "invalid"))
        return
      }
      const result = await response.json()
      if (!result.success || !result.data) throw new Error()
      setPreview(result.data)
    } catch {
      setError(t("failed"))
    } finally {
      setBusy(false)
    }
  }

  async function save(form: HTMLFormElement) {
    setBusy(true)
    setError("")
    try {
      const data = new FormData(form)
      const offer = Object.fromEntries([...data].filter(([key]) => [...fields, "currency"].includes(key as typeof fields[number] | "currency")))
      data.set("offer", JSON.stringify(offer))
      const response = await fetch("/api/import/manual", { method: "POST", body: data })
      if (!response.ok) { const body = await response.json(); setError(body.error?.message || t("saveFailed")); return }
      setSaved(true)
    } catch { setError(t("saveFailed")) } finally { setBusy(false) }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} onReset={() => { setPreview(null); setError(""); setSaved(false) }}>
          <fieldset disabled={busy} className={preview ? "hidden" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
            {fields.map(field => (
              <label key={field} className="block space-y-1 text-sm">
                <span>{t(field)}</span>
                <Input name={field} required maxLength={field === "source" ? 2048 : 160}
                  placeholder={field === "source" ? "https://detail.1688.com/offer/…html" : undefined}
                  inputMode={field === "cost" ? "decimal" : field === "minimum" ? "numeric" : "text"} />
              </label>
            ))}
            <label className="block space-y-1 text-sm">
              <span>{t("currency")}</span>
              <select
                name="currency"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="CNY">CNY</option>
                <option value="USD">USD</option>
              </select>
            </label>
            <label className="block space-y-1 text-sm"><span>{t("description")}</span><Input name="description" required maxLength={5000} /></label>
            <label className="block space-y-1 text-sm"><span>{t("price")}</span><Input name="price" type="number" min="0.01" step="0.01" required /></label>
            <label className="block space-y-1 text-sm"><span>{t("stock")}</span><Input name="stock" type="number" min="0" step="1" required /></label>
            <label className="block space-y-1 text-sm"><span>{t("images")}</span><Input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple required /></label>
          </fieldset>
          {saved && <p role="status" className="mt-3">{t("saved")} <Link className="underline" href="/admin/products">{t("manageProducts")}</Link></p>}
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          {preview && (
            <dl aria-live="polite" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map(field => (
                <div key={field}>
                  <dt className="text-xs text-muted-foreground">{t(field)}</dt>
                  <dd className="break-all">{field === "source" ? preview.offerId :
                    field === "cost" ? `${preview.cost} ${preview.currency}` : preview[field]}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-4 flex gap-2">
            {preview && !saved && <Button type="button" disabled={busy} onClick={event => { const form = event.currentTarget.form; if (form) void save(form) }}>{t("save")}</Button>}
            {preview ? <Button key="edit" type="button" onClick={() => setPreview(null)}>{t("edit")}</Button>
              : <Button key="submit" type="submit" disabled={busy}>{t("preview")}</Button>}
            <Button type="reset" variant="outline" disabled={busy}>{t("reset")}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
