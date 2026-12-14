import { NextResponse } from "next/server";
import { canAccessAdmin, getCurrentUser } from "@/lib/auth";
import { runPolicyMonitor } from "@/lib/policy-monitor";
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
  const auth = await authorize(request);
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runPolicyMonitor();
  await recordAuditLog({
    actorEmail: auth.actor,
    action: "policy_monitor.run",
    resourceType: "government_documents",
    details: result,
  });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  return GET(request);
}
