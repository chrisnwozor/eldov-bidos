import { timingSafeEqual } from "node:crypto";
import { runAlertJob } from "@/lib/jobs/alerts";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 24) return false;
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// Called once a day by a scheduler (e.g. Amazon EventBridge Scheduler).
// POST /api/jobs/alerts with header: Authorization: Bearer <CRON_SECRET>
export async function POST(request: Request) {
  if (!process.env.CRON_SECRET) {
    return Response.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";
  try {
    const result = await runAlertJob({ dryRun });
    console.info("[job:alerts]", JSON.stringify(result));
    return Response.json(result);
  } catch (error) {
    console.error("[job:alerts] failed", error);
    return Response.json({ error: "Alert job failed" }, { status: 500 });
  }
}
