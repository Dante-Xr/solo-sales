import { prisma } from "@/lib/prisma"
import { requireAdminPermission } from "@/server/services/admin-service"
import type { NextRequest } from "next/server"

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const rows = await prisma.$queryRaw<Array<{ content: Uint8Array; contentType: string; isPublished: boolean }>>`
    SELECT i."content", i."contentType", p."isPublished" FROM "ManualOfferImage" i
    JOIN "Product" p ON p."id" = i."productId" WHERE i."id" = ${id} LIMIT 1`
  const image = rows[0]
  if (!image) return new Response(null, { status: 404 })
  if (!image.isPublished) {
    try { await requireAdminPermission(request, "products.view") } catch { return new Response(null, { status: 404 }) }
  }
  return new Response(new Uint8Array(image.content), { headers: { "Content-Type": image.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } })
}
