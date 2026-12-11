import { getDatabase } from "@/lib/db/client"
import { requireApiActor, requireApiSession } from "@/lib/api/auth"
import {
  createContractResponse,
  listContractsResponse,
} from "@/lib/api/contracts"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(): Promise<Response> {
  const unauthorized = await requireApiSession()

  if (unauthorized) {
    return unauthorized
  }

  try {
    return await listContractsResponse(getDatabase())
  } catch {
    return internalErrorResponse()
  }
}

export async function POST(request: Request): Promise<Response> {
  const actor = await requireApiActor()

  if (actor instanceof Response) {
    return actor
  }

  try {
    return await createContractResponse(getDatabase(), request, actor)
  } catch {
    return internalErrorResponse()
  }
}
