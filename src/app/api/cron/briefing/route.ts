import { NextResponse } from "next/server";
import { canAccessAdmin, getCurrentUser } from "@/lib/auth";
import { verifyCronAuthorization } from "@/lib/security";
import { generateIntelligenceReport } from "@/lib/reports";

export async function GET(request: Request) {
  const isCron = verifyCronAuthorization(request.headers.get("authorization"));
  const user = isCron ? null : await getCurrentUser();
  if (!isCron && !canAccessAdmin(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const morning = await generateIntelligenceReport("morning_briefing");
  const migration = await generateIntelligenceReport("daily_migration");

  return NextResponse.json({
    ok: true,
    generated: [morning.id, migration.id],
    timestamp: new Date().toISOString(),
  });
}
