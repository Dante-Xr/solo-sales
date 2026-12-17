import { NextRequest } from "next/server"
import { handleApiError, successResponse } from "@/server/contracts/api"
import { requireAdminPermission } from "@/server/services/admin-service"
import { listAdminProducts, parseListProductsQuery } from "@/server/services/product-service"

export async function GET(request: NextRequest) {
  try {
    await requireAdminPermission(request, "products.view")
    // 产品列表保留原查询参数协议，解析和缓存策略统一放在 service 层。
    const query = parseListProductsQuery(request.nextUrl.searchParams)
    const result = await listAdminProducts(query)

    // listAdminProducts 已统一返回 success/data；route 只负责用响应 helper 保留缓存标记。
    return successResponse(result.data, {
      fromCache: "fromCache" in result && result.fromCache === true,
    })
  } catch (error: unknown) {
    return handleApiError(error)
  }
}
