import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth/dal";
import { getFileAccess } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Files are never public: every download checks the session first.
export async function GET(_request: Request, ctx: RouteContext<"/api/files/[fileId]">) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { fileId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(fileId)) return Response.json({ error: "Not found" }, { status: 404 });

  const [file] = await getDb()
    .select()
    .from(schema.documentFiles)
    .where(eq(schema.documentFiles.id, fileId))
    .limit(1);
  if (!file) return Response.json({ error: "Not found" }, { status: 404 });

  const access = await getFileAccess(file.storageKey, file.originalName, file.contentType);
  if (access.kind === "redirect") {
    return Response.redirect(access.url, 302);
  }
  return new Response(new Uint8Array(access.body), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename="${file.originalName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
