import { NextResponse } from "next/server";
import { loadStore } from "@/lib/store";
import { generateIntelligenceReport, REPORT_TYPES } from "@/lib/reports";

export async function GET() {
  const store = loadStore();
  return NextResponse.json({
    reports: store.reports,
    reportTypes: REPORT_TYPES,
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const reportType =
    typeof body.reportType === "string" ? body.reportType : "morning_briefing";

  const report = await generateIntelligenceReport(reportType);
  return NextResponse.json({ report }, { status: 201 });
}
