import { NextRequest } from "next/server"
import { handleApiError, successResponse } from "@/server/contracts/api"
import { requireAdminPermission } from "@/server/services/admin-service"
import { getAdminProductDetail } from "@/server/services/product-service"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminPermission(request, "products.view")
    const { id } = await params
    const product = await getAdminProductDetail(id)

    return successResponse(product)
  } catch (error: unknown) {
    return handleApiError(error)
  }
}
