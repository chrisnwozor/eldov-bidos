import { getDatabase } from "@/lib/db/client"
import { requireApiSession } from "@/lib/api/auth"
import {
  createSupplierResponse,
  listSuppliersResponse,
} from "@/lib/api/suppliers"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    return await listSuppliersResponse(getDatabase())
  } catch {
    return internalErrorResponse()
  }
}

export async function POST(request: Request): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    return await createSupplierResponse(getDatabase(), request)
  } catch {
    return internalErrorResponse()
  }
}
