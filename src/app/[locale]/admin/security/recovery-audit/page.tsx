/**
 * 修改时间：2026-12-16 16:15:00 +08:00
 * 修改内容：接入 AdminPageHeader、AdminTableState 与 useLocale 双语国际化，统一审计列表容器与权限错误重试体验。
 * 修改模型：Gemini
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import { RefreshCw, ShieldAlert } from "lucide-react"
import { useLocale } from "next-intl"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AdminPageHeader } from "@/components/admin/AdminPageHeader"
import { AdminTableState } from "@/components/admin/AdminTableState"

type AuditRecord = {
  id: string
  scope: string
  result: string
  failureCode: string | null
  accountFingerprint: string
  ipFingerprint: string | null
  jobId: string | null
  createdAt: string
}

export default function RecoveryAuditPage() {
  const locale = useLocale()
  const isZh = locale === "zh"

  const [records, setRecords] = useState<AuditRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/admin/security/recovery-audit", { cache: "no-store" })
      if (!response.ok) throw new Error("forbidden")
      const body = (await response.json()) as { records: AuditRecord[] }
      setRecords(Array.isArray(body.records) ? body.records : [])
    } catch {
      setError(isZh ? "无权查看恢复安全审计。" : "Insufficient permissions to view recovery security audit.")
    } finally {
      setLoading(false)
    }
  }, [isZh])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        icon={ShieldAlert}
        title={isZh ? "账号恢复安全审计" : "Recovery Security Audit"}
        description={isZh ? "仅显示脱敏账户和 IP 指纹。" : "Displays masked account and IP fingerprints only."}
        actions={
          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            disabled={loading}
            aria-label={isZh ? "刷新" : "Refresh"}
          >
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <AdminTableState
            loading={loading}
            error={Boolean(error)}
            errorMessage={error}
            isEmpty={records.length === 0}
            emptyMessage={isZh ? "暂无记录" : "No audit records"}
            onRetry={() => void load()}
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isZh ? "时间" : "Time"}</TableHead>
                    <TableHead>{isZh ? "范围" : "Scope"}</TableHead>
                    <TableHead>{isZh ? "结果" : "Result"}</TableHead>
                    <TableHead>{isZh ? "原因" : "Reason"}</TableHead>
                    <TableHead>{isZh ? "账户指纹" : "Account Fingerprint"}</TableHead>
                    <TableHead>{isZh ? "任务" : "Job ID"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="whitespace-nowrap">
                        {new Date(record.createdAt).toLocaleString(isZh ? "zh-CN" : "en-US")}
                      </TableCell>
                      <TableCell>{record.scope}</TableCell>
                      <TableCell>{record.result}</TableCell>
                      <TableCell>{record.failureCode || "-"}</TableCell>
                      <TableCell className="font-mono">{record.accountFingerprint}</TableCell>
                      <TableCell className="font-mono">{record.jobId || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AdminTableState>
        </CardContent>
      </Card>
    </div>
  )
}
