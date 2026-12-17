import type { NextRequest } from "next/server"
import { handleApiError, successResponse } from "@/server/contracts/api"
import { requireAdminPermission } from "@/server/services/admin-service"
import { previewOffer } from "@/server/services/offer-preview"

export async function POST(request: NextRequest) {
  try {
    await requireAdminPermission(request, "import.execute")
    return successResponse(previewOffer(await request.json().catch(() => null)))
  } catch (error) {
    return handleApiError(error)
  }
}
