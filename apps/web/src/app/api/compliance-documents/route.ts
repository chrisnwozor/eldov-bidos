import { getDatabase } from "@/lib/db/client"
import {
  createComplianceDocumentResponse,
  listComplianceDocumentsResponse,
} from "@/lib/api/compliance-documents"
import { internalErrorResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(): Promise<Response> {
  try {
    return await listComplianceDocumentsResponse(getDatabase())
  } catch {
    return internalErrorResponse()
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    return await createComplianceDocumentResponse(getDatabase(), request)
  } catch {
    return internalErrorResponse()
  }
}
