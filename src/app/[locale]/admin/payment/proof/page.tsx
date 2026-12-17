/**
 * 修改时间：2026-12-16 16:15:00 +08:00
 * 修改内容：接入 AdminPageHeader 与 useLocale 中英文双语适配，统一审核页面排版与英文后台提示一致性。
 * 修改模型：Gemini
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import { useLocale } from "next-intl"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { AlertCircle, CheckCircle, Loader2, ReceiptText, RefreshCw, XCircle, ZoomIn } from "lucide-react"

interface PaymentProof {
  id: string
  orderId: string
  amount: number
  proofImageUrl: string
  paymentMethod: string
  status: string
  ocrAmount: number | null
  ocrConfidence: number | null
  ocrTimestamp: string | null
  isOcrMatched: boolean
  createdAt: string
  order: {
    id: string
    totalAmount: number
    user: {
      name: string
      email: string
    }
  }
}

const PRESET_REJECT_REASONS_ZH = [
  "转账金额与订单金额不一致",
  "凭证截图模糊或关键信息缺失",
  "疑似重复提交的历史凭证",
  "收款账户信息不匹配",
] as const

const PRESET_REJECT_REASONS_EN = [
  "Transfer amount does not match the order total",
  "Receipt screenshot is blurry or missing key details",
  "Suspected duplicate payment receipt",
  "Recipient account details do not match",
] as const

/**
 * 支付凭证审核页面
 * @description 提供待审核列表、OCR 比对信息、凭证大图预览与带二次确认的审核/驳回闭环
 */
export default function PaymentProofReviewPage() {
  const locale = useLocale()
  const isZh = locale === "zh"

  const [proofs, setProofs] = useState<PaymentProof[]>([])
  const [selectedProof, setSelectedProof] = useState<PaymentProof | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // 审核确认 / 驳回理由 / 图片放大弹窗状态
  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState("")
  const [rejectError, setRejectError] = useState<string | null>(null)
  const [zoomDialogOpen, setZoomDialogOpen] = useState(false)

  const presetReasons = isZh ? PRESET_REJECT_REASONS_ZH : PRESET_REJECT_REASONS_EN

  const fetchPendingProofs = useCallback(async () => {
    setLoading(true)
    setFetchError(null)
    try {
      const response = await fetch("/api/admin/payment/proof/pending")
      if (!response.ok) throw new Error("Failed to fetch pending proofs")
      const data = await response.json()
      setProofs(Array.isArray(data.proofs) ? data.proofs : [])
    } catch (error: unknown) {
      console.error("Failed to fetch proofs:", error)
      const message = isZh
        ? "加载待审核凭证失败，请点击重试"
        : "Failed to load pending payment proofs, please retry"
      setFetchError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [isZh])

  useEffect(() => {
    void fetchPendingProofs()
  }, [fetchPendingProofs])

  async function submitReview(proofId: string, action: "approve" | "reject", reason?: string) {
    setSubmitting(true)
    try {
      const response = await fetch(`/api/admin/payment/proof/${proofId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          rejectReason: action === "reject" ? reason ?? null : null,
        }),
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new Error(error.error || (isZh ? "审核提交失败" : "Failed to submit review"))
      }

      toast.success(
        action === "approve"
          ? isZh
            ? "已审核通过该支付凭证"
            : "Payment proof approved"
          : isZh
            ? "已拒绝该支付凭证"
            : "Payment proof rejected"
      )
      setApproveDialogOpen(false)
      setRejectDialogOpen(false)
      setRejectReason("")
      setRejectError(null)
      setSelectedProof(null)
      void fetchPendingProofs()
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : isZh
            ? "审核失败，请稍后重试"
            : "Review failed, please try again later"
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleOpenRejectDialog() {
    setRejectReason("")
    setRejectError(null)
    setRejectDialogOpen(true)
  }

  function handleConfirmReject() {
    const trimmed = rejectReason.trim()
    if (!trimmed) {
      setRejectError(isZh ? "请填写或选择拒绝原因" : "Please enter or select a rejection reason")
      return
    }
    if (!selectedProof) return
    void submitReview(selectedProof.id, "reject", trimmed)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-32 w-full rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-[460px] w-full rounded-lg" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ReceiptText}
        title={isZh ? "支付凭证审核" : "Payment Proof Review"}
        description={
          isZh
            ? "当前为人工审核模式，请核对转账金额与 OCR 识别结果后再执行通过或拒绝。"
            : "Manual review mode: verify transfer amount and OCR results before approving or rejecting."
        }
        actions={
          <Button variant="outline" size="sm" onClick={() => void fetchPendingProofs()} disabled={loading || submitting}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {isZh ? "刷新列表" : "Refresh"}
          </Button>
        }
      />

      {fetchError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
          <AlertCircle className="mb-3 h-10 w-10 text-destructive" />
          <p className="text-sm font-medium text-destructive">{fetchError}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => void fetchPendingProofs()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {isZh ? "重新加载" : "Retry"}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* 待审核列表 */}
          <div className="space-y-4">
            <h2 className="font-semibold">
              {isZh ? `待审核 (${proofs.length})` : `Pending Review (${proofs.length})`}
            </h2>

            {proofs.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-card py-12 text-center text-sm text-muted-foreground">
                {isZh ? "暂无待审核凭证" : "No pending payment proofs"}
              </div>
            ) : (
              proofs.map((proof) => (
                <button
                  type="button"
                  key={proof.id}
                  className={`block w-full cursor-pointer rounded-lg border bg-card p-4 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selectedProof?.id === proof.id
                      ? "border-info/60 bg-info/10"
                      : "hover:bg-muted/70"
                  }`}
                  onClick={() => setSelectedProof(proof)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium">
                        {isZh ? `订单 #${proof.orderId.slice(0, 8)}` : `Order #${proof.orderId.slice(0, 8)}`}
                      </p>
                      <p className="text-2xl font-bold tabular-nums text-primary">
                        ${Number(proof.amount).toFixed(2)}
                      </p>

                      {proof.ocrAmount !== null && (
                        <div className="mt-2 text-sm">
                          <p className={proof.isOcrMatched ? "text-success" : "text-warning"}>
                            {isZh ? "OCR 识别：" : "OCR Amount: "}${Number(proof.ocrAmount).toFixed(2)}
                            {proof.isOcrMatched
                              ? isZh
                                ? " ✓ 匹配"
                                : " ✓ Matched"
                              : isZh
                                ? " ⚠ 不匹配"
                                : " ⚠ Mismatch"}
                          </p>
                          {proof.ocrConfidence !== null && (
                            <p className="text-muted-foreground">
                              {isZh ? "置信度：" : "Confidence: "}
                              {(proof.ocrConfidence * 100).toFixed(0)}%
                            </p>
                          )}
                        </div>
                      )}

                      <p className="mt-2 text-xs text-muted-foreground">
                        {isZh ? "用户：" : "User: "}
                        {proof.order.user.name || proof.order.user.email}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(proof.createdAt).toLocaleString(isZh ? "zh-CN" : "en-US")}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* 凭证详情 */}
          {selectedProof ? (
            <div className="rounded-lg border bg-card p-6 shadow-sm md:sticky md:top-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">{isZh ? "凭证详情" : "Proof Details"}</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setZoomDialogOpen(true)}
                  aria-label={isZh ? "放大查看凭证图片" : "Zoom in proof image"}
                >
                  <ZoomIn className="mr-1.5 h-4 w-4" />
                  {isZh ? "放大查看" : "Zoom In"}
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setZoomDialogOpen(true)}
                className="relative mb-4 block h-80 w-full cursor-zoom-in overflow-hidden rounded border bg-muted"
                aria-label={isZh ? "点击放大查看支付凭证" : "Click to zoom payment proof"}
              >
                <Image
                  src={selectedProof.proofImageUrl}
                  alt={isZh ? "支付凭证" : "Payment proof"}
                  fill
                  className="object-contain"
                />
              </button>

              <div className="mb-4 space-y-1.5 rounded-lg bg-muted p-3.5 text-sm">
                <p>
                  <strong>{isZh ? "订单金额：" : "Order Total: "}</strong>
                  <span className="tabular-nums">${Number(selectedProof.order.totalAmount).toFixed(2)}</span>
                </p>
                <p>
                  <strong>{isZh ? "支付方式：" : "Payment Method: "}</strong>
                  {selectedProof.paymentMethod.includes("alipay")
                    ? isZh
                      ? "支付宝"
                      : "Alipay"
                    : isZh
                      ? "微信"
                      : "WeChat Pay"}
                </p>
                {selectedProof.ocrAmount !== null && (
                  <>
                    <p>
                      <strong>{isZh ? "OCR 金额：" : "OCR Amount: "}</strong>
                      <span className="tabular-nums">${Number(selectedProof.ocrAmount).toFixed(2)}</span>
                    </p>
                    <p>
                      <strong>{isZh ? "匹配状态：" : "OCR Match: "}</strong>
                      <span className={selectedProof.isOcrMatched ? "text-success" : "text-warning"}>
                        {selectedProof.isOcrMatched
                          ? isZh
                            ? "✓ 匹配"
                            : "✓ Matched"
                          : isZh
                            ? "⚠ 不匹配"
                            : "⚠ Mismatch"}
                      </span>
                    </p>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  onClick={() => setApproveDialogOpen(true)}
                  disabled={submitting}
                  className="flex-1 bg-success text-white hover:bg-success/90 dark:text-[#0c1022]"
                >
                  {submitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle className="mr-2 h-4 w-4" />
                  )}
                  {isZh ? "审核通过" : "Approve"}
                </Button>
                <Button
                  onClick={handleOpenRejectDialog}
                  disabled={submitting}
                  variant="outline"
                  className="flex-1 border-destructive text-destructive hover:bg-destructive/10"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  {isZh ? "审核拒绝" : "Reject"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-dashed bg-card p-6 text-sm text-muted-foreground">
              {isZh ? "请选择左侧一条待审核凭证查看详情" : "Select a pending proof on the left to inspect"}
            </div>
          )}
        </div>
      )}

      {/* 审核通过二次确认弹窗 */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isZh ? "确认审核通过" : "Confirm Approval"}</DialogTitle>
            <DialogDescription>
              {isZh
                ? `通过后订单 #${selectedProof?.orderId.slice(0, 8)} 将标记为已支付并进入后续履约流程，请确认金额与凭证无误。`
                : `Approving will mark order #${selectedProof?.orderId.slice(0, 8)} as paid and proceed to fulfillment. Confirm the amount and receipt match.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialogOpen(false)} disabled={submitting}>
              {isZh ? "取消" : "Cancel"}
            </Button>
            <Button
              onClick={() => selectedProof && void submitReview(selectedProof.id, "approve")}
              disabled={submitting}
              className="bg-success text-white hover:bg-success/90 dark:text-[#0c1022]"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isZh ? "确认通过" : "Confirm Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 拒绝原因填写弹窗 */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isZh ? "拒绝支付凭证" : "Reject Payment Proof"}</DialogTitle>
            <DialogDescription>
              {isZh
                ? "请选择或填写拒绝原因，系统将同步记录审核结果以便通知客户重新提交。"
                : "Select or enter a rejection reason so the customer can be notified to resubmit."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex flex-wrap gap-2">
              {presetReasons.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setRejectReason(preset)
                    setRejectError(null)
                  }}
                  className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs text-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10"
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="reject-reason">{isZh ? "拒绝原因 *" : "Rejection Reason *"}</Label>
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value)
                  if (rejectError) setRejectError(null)
                }}
                placeholder={isZh ? "请输入具体的拒绝原因..." : "Enter detailed rejection reason..."}
                rows={3}
                disabled={submitting}
              />
              {rejectError && (
                <p className="text-xs font-medium text-destructive">{rejectError}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)} disabled={submitting}>
              {isZh ? "取消" : "Cancel"}
            </Button>
            <Button variant="destructive" onClick={handleConfirmReject} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isZh ? "确认拒绝" : "Confirm Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 凭证大图预览弹窗 */}
      <Dialog open={zoomDialogOpen} onOpenChange={setZoomDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{isZh ? "凭证大图预览" : "Proof Image Preview"}</DialogTitle>
          </DialogHeader>
          {selectedProof && (
            <div className="relative h-[70vh] w-full rounded-lg bg-muted">
              <Image
                src={selectedProof.proofImageUrl}
                alt={isZh ? "支付凭证大图" : "Payment proof preview"}
                fill
                className="object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
