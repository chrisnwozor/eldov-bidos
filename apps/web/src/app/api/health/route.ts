import { getDatabase } from "@/lib/db/client"
import { healthResponse } from "@/lib/api/health"
import { jsonResponse } from "@/lib/api/responses"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(): Promise<Response> {
  try {
    return await healthResponse(getDatabase())
  } catch {
    return jsonResponse({ status: "error", db: "error" }, 503)
  }
}
