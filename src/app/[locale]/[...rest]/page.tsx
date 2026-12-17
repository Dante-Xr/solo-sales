/**
 * 修改时间：2026-12-16 17:00:00 +08:00
 * 修改内容：新增 locale 下的 catch-all 路由并调用 notFound()，确保未知路径能正确触发多语言自定义 [locale]/not-found.tsx。
 * 修改模型：Gemini
 */
import { notFound } from "next/navigation"

export default function CatchAllNotFoundPage() {
  notFound()
}
