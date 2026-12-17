import "server-only"

import { z } from "zod"
import { validationError } from "@/server/contracts/errors"

// 只读取标准详情链接中的数字标识，不跟随短链、不请求用户提供的网址。
const source = z.string().trim().max(2048).transform((value) => {
  const match = /^https:\/\/detail\.1688\.com\/offer\/([1-9]\d{0,19})\.html(?:[?#][^\s]*)?$/.exec(value)
  return match?.[1] ?? value
}).pipe(z.string().regex(/^[1-9]\d{0,19}$/))

const field = z.string().trim().min(1).max(160)
const schema = z.strictObject({
  source,
  supplier: field,
  name: field,
  variant: field,
  cost: z.string().trim().regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/).refine(v => Number(v) > 0),
  currency: z.enum(["CNY", "USD"]),
  minimum: z.string().trim().regex(/^[1-9]\d{0,7}$/).transform(Number),
  destination: field,
  authorization: field,
})

export function previewOffer(input: unknown) {
  const result = schema.safeParse(input)
  if (!result.success) throw validationError("1688 商品资料无效", result.error.issues)
  const { source: offerId, ...details } = result.data
  return { offerId, ...details, mode: "manual" as const }
}
