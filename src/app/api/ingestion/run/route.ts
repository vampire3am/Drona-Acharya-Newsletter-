import { NextResponse } from "next/server";
import { canAccessAdmin, getCurrentUser } from "@/lib/auth";
import { runLiveIngestion } from "@/lib/ingestion";
import { verifyCronAuthorization } from "@/lib/security";
import { recordAuditLog } from "@/lib/store";

async function authorize(request: Request): Promise<{ ok: boolean; actor: string }> {
  if (verifyCronAuthorization(request.headers.get("authorization"))) {
    return { ok: true, actor: "vercel-cron" };
  }
  const user = await getCurrentUser();
  if (canAccessAdmin(user)) {
    return { ok: true, actor: user!.email };
  }
  return { ok: false, actor: "unauthorized" };
}

export async function GET(request: Request) {
  // Vercel Cron issues GET requests with Authorization: Bearer <CRON_SECRET>
  const auth = await authorize(request);
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized. Admin role or CRON_SECRET required." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const tier = searchParams.get("tier") || "all";
  const enrich = searchParams.get("enrich") !== "false";

  const job = await runLiveIngestion({ tier, enrichWithAi: enrich, maxAiPerRun: 4 });
  await recordAuditLog({
    actorEmail: auth.actor,
    action: "ingestion.run",
    resourceType: "ingestion_job",
    resourceId: job.id,
    details: { tier, ingested: job.articlesIngested, updated: job.articlesUpdated },
  });
  return NextResponse.json({ job });
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized. Admin role or CRON_SECRET required." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const tier = typeof body.tier === "string" ? body.tier : "all";
  const enrichWithAi = body.enrichWithAi !== false;

  const job = await runLiveIngestion({ tier, enrichWithAi, maxAiPerRun: 4 });
  await recordAuditLog({
    actorEmail: auth.actor,
    action: "ingestion.manual_sync",
    resourceType: "ingestion_job",
    resourceId: job.id,
    details: { tier, ingested: job.articlesIngested, updated: job.articlesUpdated },
  });
  return NextResponse.json({ job });
}
