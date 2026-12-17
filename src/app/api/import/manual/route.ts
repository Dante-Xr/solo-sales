import { randomUUID } from "node:crypto"
import sharp from "sharp"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { previewOffer } from "@/server/services/offer-preview"
import { requireAdminPermission } from "@/server/services/admin-service"
import { badRequest, conflict } from "@/server/contracts/errors"
import { handleApiError, createdResponse } from "@/server/contracts/api"
import type { NextRequest } from "next/server"

export async function POST(request: NextRequest) {
  try {
    await requireAdminPermission(request, "import.execute")
    const form = await request.formData()
    const raw = form.get("offer")
    if (typeof raw !== "string") throw badRequest("商品资料无效")
    let parsed: unknown
    try { parsed = JSON.parse(raw) } catch { throw badRequest("商品资料无效") }
    const offer = previewOffer(parsed)
    const sale = z.coerce.number().positive().max(99999999).safeParse(form.get("price"))
    const stock = z.coerce.number().int().nonnegative().max(10000000).safeParse(form.get("stock"))
    const description = String(form.get("description") || "").trim()
    if (!sale.success || !stock.success || !description || description.length > 5000) throw badRequest("请填写有效的售价、可售库存和商品描述")
    const images = form.getAll("images")
    if (!images.length || images.length > 5) throw badRequest("请选择一至五张图片")
    const processed = await Promise.all(images.map(async image => {
      if (!(image instanceof File) || image.size === 0 || image.size > 5 * 1024 * 1024) throw badRequest("单张图片不能超过 5 MB")
      try {
        const data = await sharp(Buffer.from(await image.arrayBuffer()), { limitInputPixels: 25000000 }).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer()
        return { id: randomUUID(), data }
      } catch { throw badRequest("图片格式无效") }
    }))
    const productId = randomUUID()
    try {
      const product = await prisma.$transaction(async tx => {
        const result = await tx.product.create({ data: {
          id: productId, name: offer.name, description, price: sale.data,
          stock: stock.data, isPublished: false,
          images: processed.map(image => `/api/product-images/${image.id}`),
        } })
        await tx.$executeRaw`INSERT INTO "ManualOffer" ("id","offerId","variant","productId","metadata") VALUES (${randomUUID()},${offer.offerId},${offer.variant},${productId},${JSON.stringify(offer)}::jsonb)`
        for (const image of processed) {
          await tx.$executeRaw`INSERT INTO "ManualOfferImage" ("id","productId","contentType","content") VALUES (${image.id},${productId},'image/webp',${image.data})`
        }
        return result
      })
      return createdResponse(product)
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2010" && JSON.stringify(error).includes("23505")) throw conflict("该商品及规格已导入")
      throw error
    }
  } catch (error) { return handleApiError(error) }
}
