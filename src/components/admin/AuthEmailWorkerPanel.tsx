/**
 * 修改时间：2026-12-16 16:15:00 +08:00
 * 修改内容：移除原生 window.confirm 阻塞弹窗改为结构化 Dialog，补全中英文双语国际化及 Toast 反馈与下拉框统一样式。
 * 修改模型：Gemini
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Play, RefreshCw, Timer } from "lucide-react"
import { useLocale } from "next-intl"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

type WorkerConfig = {
  id: string
  enabled: boolean
  intervalMinutes: number
  batchSize: number
  lastHeartbeatAt: string | null
  lastCompletedAt: string | null
  consecutiveFailures: number
  lastError: string | null
}

type WorkerStatus = {
  config: WorkerConfig
  runs: Array<{ id: string; trigger: string; status: string; processed: number; delivered: number; deadLettered: number; error: string | null; startedAt: string }>
  deadLetters: Array<{ id: string; attempts: number; maxAttempts: number; lastError: string | null; createdAt: string }>
}

export function AuthEmailWorkerPanel() {
  const locale = useLocale()
  const isZh = locale === "zh"

  const [status, setStatus] = useState<WorkerStatus | null>(null)
  const [canManage, setCanManage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [confirmRunOpen, setConfirmRunOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [workerResponse, meResponse] = await Promise.all([
        fetch("/api/admin/settings/auth-email-worker", { cache: "no-store" }),
        fetch("/api/admin/auth/me", { cache: "no-store" }),
      ])
      if (!workerResponse.ok) {
        throw new Error(isZh ? "无权查看认证邮件任务调度" : "Insufficient permissions to view auth email worker")
      }
      const workerBody = (await workerResponse.json()) as { data: WorkerStatus }
      const meBody = (await meResponse.json()) as { data?: { permissions?: string[] } }
      setStatus(workerBody.data)
      setCanManage(meBody.data?.permissions?.includes("worker.manage") ?? false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : isZh
            ? "无法加载认证邮件任务调度"
            : "Unable to load auth email worker"
      )
    } finally {
      setLoading(false)
    }
  }, [isZh])

  useEffect(() => {
    void load()
  }, [load])

  const save = async (next: Pick<WorkerConfig, "enabled" | "intervalMinutes" | "batchSize">) => {
    setSaving(true)
    setError("")
    try {
      const response = await fetch("/api/admin/settings/auth-email-worker", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      })
      const body = (await response.json()) as { data?: WorkerConfig; error?: { message?: string } }
      if (!response.ok || !body.data) {
        throw new Error(body.error?.message || (isZh ? "保存失败" : "Save failed"))
      }
      setStatus((current) => (current ? { ...current, config: body.data! } : current))
      toast.success(isZh ? "任务调度配置已更新" : "Worker configuration updated")
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : isZh ? "保存失败" : "Save failed"
      setError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const executeRunNow = async () => {
    setConfirmRunOpen(false)
    setSaving(true)
    setError("")
    try {
      const response = await fetch("/api/admin/settings/auth-email-worker/run", { method: "POST" })
      if (!response.ok) {
        const body = (await response.json()) as { error?: { message?: string } }
        throw new Error(body.error?.message || (isZh ? "手动执行失败" : "Manual run failed"))
      }
      toast.success(isZh ? "已触发认证邮件任务执行" : "Auth email worker executed")
      await load()
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : isZh ? "手动执行失败" : "Manual run failed"
      setError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const formatDate = (value: string | null) =>
    value ? new Date(value).toLocaleString(isZh ? "zh-CN" : "en-US") : isZh ? "从未" : "Never"

  const triggerLabel = (value: string) => {
    if (value === "MANUAL") return isZh ? "手动" : "Manual"
    if (value === "HTTP") return isZh ? "应急接口" : "Emergency HTTP"
    return isZh ? "定时任务" : "Scheduled"
  }

  if (loading) {
    return (
      <div className="flex min-h-52 items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!status) {
    return (
      <p className="text-sm text-destructive">
        {error || (isZh ? "认证邮件任务调度不可用" : "Auth email worker unavailable")}
      </p>
    )
  }

  const { config } = status
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Timer className="size-5" />
              {isZh ? "认证邮件任务" : "Auth Email Worker"}
            </CardTitle>
            <CardDescription>
              {isZh
                ? "每分钟由部署平台唤醒，实际消费频率由此配置控制。"
                : "Triggered every minute by the platform; actual consumption cadence is controlled here."}
            </CardDescription>
          </div>
          <Badge variant={config.enabled ? "default" : "secondary"}>
            {config.enabled ? (isZh ? "已启用" : "Enabled") : isZh ? "已停用" : "Disabled"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex items-center justify-between gap-4 border-b pb-4">
            <div>
              <Label htmlFor="worker-enabled">
                {isZh ? "启用认证邮件 worker" : "Enable auth email worker"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {isZh
                  ? "启用前会验证数据库、Redis、加密密钥与 SMTP 登录。"
                  : "Validates database, Redis, encryption key, and SMTP credentials before enabling."}
              </p>
            </div>
            <Switch
              id="worker-enabled"
              checked={config.enabled}
              disabled={!canManage || saving}
              onCheckedChange={(enabled) =>
                void save({
                  enabled,
                  intervalMinutes: config.intervalMinutes,
                  batchSize: config.batchSize,
                })
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="worker-interval">{isZh ? "执行间隔" : "Interval"}</Label>
              <select
                id="worker-interval"
                value={config.intervalMinutes}
                disabled={!canManage || saving}
                onChange={(event) =>
                  void save({
                    enabled: config.enabled,
                    intervalMinutes: Number(event.target.value),
                    batchSize: config.batchSize,
                  })
                }
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value={1}>{isZh ? "每 1 分钟" : "Every 1 min"}</option>
                <option value={2}>{isZh ? "每 2 分钟" : "Every 2 mins"}</option>
                <option value={5}>{isZh ? "每 5 分钟" : "Every 5 mins"}</option>
                <option value={10}>{isZh ? "每 10 分钟" : "Every 10 mins"}</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="worker-batch">{isZh ? "单次批量" : "Batch Size"}</Label>
              <select
                id="worker-batch"
                value={config.batchSize}
                disabled={!canManage || saving}
                onChange={(event) =>
                  void save({
                    enabled: config.enabled,
                    intervalMinutes: config.intervalMinutes,
                    batchSize: Number(event.target.value),
                  })
                }
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value={1}>{isZh ? "1 封" : "1 email"}</option>
                <option value={3}>{isZh ? "3 封" : "3 emails"}</option>
                <option value={5}>{isZh ? "5 封" : "5 emails"}</option>
                <option value={10}>{isZh ? "10 封" : "10 emails"}</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>
              {isZh ? "最近心跳：" : "Last heartbeat: "}
              {formatDate(config.lastHeartbeatAt)}
            </span>
            <span>
              {isZh ? "连续失败：" : "Consecutive failures: "}
              {config.consecutiveFailures}
            </span>
            {canManage && (
              <Button size="sm" onClick={() => setConfirmRunOpen(true)} disabled={!config.enabled || saving}>
                <Play className="size-4" />
                {isZh ? "立即执行" : "Run Now"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle>{isZh ? "最近运行" : "Recent Runs"}</CardTitle>
            <CardDescription>
              {isZh ? "保留最近 30 天的运行记录。" : "Retains run logs from the past 30 days."}
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            aria-label={isZh ? "刷新任务状态" : "Refresh worker status"}
          >
            <RefreshCw className="size-4" />
          </Button>
        </CardHeader>
        <CardContent>
          {status.runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">{isZh ? "暂无运行记录" : "No run records yet"}</p>
          ) : (
            <div className="space-y-3">
              {status.runs.map((run) => (
                <div key={run.id} className="grid gap-1 border-b pb-3 text-sm sm:grid-cols-[1fr_auto_auto]">
                  <span>
                    {formatDate(run.startedAt)} · {triggerLabel(run.trigger)}
                  </span>
                  <span>
                    {run.status === "SUCCEEDED"
                      ? isZh
                        ? `已投递 ${run.delivered} 封`
                        : `Delivered ${run.delivered}`
                      : run.status === "SKIPPED"
                        ? isZh
                          ? "已跳过"
                          : "Skipped"
                        : isZh
                          ? "失败"
                          : "Failed"}
                  </span>
                  <span className="text-muted-foreground">
                    {run.error || (isZh ? `处理 ${run.processed} 个任务` : `Processed ${run.processed}`)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{isZh ? "认证邮件死信" : "Dead Letter Queue"}</CardTitle>
          <CardDescription>
            {isZh
              ? "超过 15 分钟未投递或重试耗尽的任务不会再发送。"
              : "Jobs undelivered after 15 minutes or out of retries will not be retried."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status.deadLetters.length === 0 ? (
            <p className="text-sm text-muted-foreground">{isZh ? "暂无死信任务" : "No dead-letter jobs"}</p>
          ) : (
            <div className="space-y-3">
              {status.deadLetters.map((job) => (
                <div key={job.id} className="flex flex-wrap justify-between gap-2 border-b pb-3 text-sm">
                  <span>{formatDate(job.createdAt)}</span>
                  <span>
                    {isZh ? `尝试 ${job.attempts}/${job.maxAttempts}` : `Attempts ${job.attempts}/${job.maxAttempts}`}
                  </span>
                  <span className="text-muted-foreground">
                    {job.lastError || (isZh ? "未知错误" : "Unknown error")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmRunOpen} onOpenChange={setConfirmRunOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isZh ? "确认立即执行" : "Confirm Manual Execution"}</DialogTitle>
            <DialogDescription>
              {isZh
                ? "立即执行会消费当前待发认证邮件队列，是否继续？"
                : "Running now will immediately consume pending authentication emails. Continue?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmRunOpen(false)} disabled={saving}>
              {isZh ? "取消" : "Cancel"}
            </Button>
            <Button onClick={() => void executeRunNow()} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isZh ? "确认执行" : "Run Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
